// The part that makes Acorn proactive: a server-side clock that pushes reminders and the morning digest
// to your phone (Telegram) even when no browser is open.
import { db, meta, persist } from "./db";
import { tgSend, tgConfigured, tgPaired, markSurfaced } from "./telegram";
import { buildDigest, digestText, localDate, localHour } from "./digest";

const g = globalThis as unknown as { __acornSched?: NodeJS.Timeout };
const DIGEST_HOUR = () => Math.min(23, Math.max(0, +(process.env.DIGEST_HOUR ?? 9)));
const channelOn = () => tgConfigured() && tgPaired();

export async function tick(now = Date.now()) {
  const d = db(); let dirty = false;
  for (const r of d.reminders) {
    if (r.done || r.pushed || r.due > now) continue;
    if (now - r.due > 36 * 36e5) { r.pushed = true; dirty = true; continue; } // too old to be useful (server was off)
    if (!channelOn()) { r.pushed = true; dirty = true; continue; } // nothing to push to; the extension/web app still show it
    const late = now - r.due > 10 * 60e3 ? " (it was due earlier — Acorn was offline)" : "";
    if (await tgSend(`🔔 ${r.title}${late}`)) { r.pushed = true; dirty = true; }
  }
  const m = meta();
  if (localHour(now) >= DIGEST_HOUR() && m.lastDigest !== localDate(now)) {
    const dg = buildDigest(now), text = digestText(dg, now);
    if (!text) { m.lastDigest = localDate(now); dirty = true; }
    else if (!channelOn() || (await tgSend(text))) { m.lastDigest = localDate(now); if (channelOn()) markSurfaced(dg.forgotten); dirty = true; }
  }
  if (dirty) persist();
}
export function startScheduler() {
  if (g.__acornSched) return;
  g.__acornSched = setInterval(() => tick().catch((e) => console.error("[acorn] scheduler:", e)), 60_000);
  setTimeout(() => tick().catch((e) => console.error("[acorn] scheduler:", e)), 5000);
  console.log(`[acorn] scheduler on — reminders every minute, digest at ${DIGEST_HOUR()}:00 ${process.env.TZ || ""}`);
}
