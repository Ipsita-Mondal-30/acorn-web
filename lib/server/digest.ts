// What Acorn brings back to you: today's reminders, deadlines closing in, and saved things you've forgotten.
import { Memory, Reminder } from "../types";
import { db, persist } from "./db";

const DAY = 864e5;
const tz = () => process.env.TZ || "Asia/Kolkata";
export const localDate = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: tz() });
export const localMinutes = (t = Date.now()) => { const p = new Date(t).toLocaleString("en-GB", { timeZone: tz(), hour: "2-digit", minute: "2-digit", hour12: false }).split(":"); return (+p[0] % 24) * 60 + +p[1]; };
export const localHour = (t = Date.now()) => +new Date(t).toLocaleString("en-GB", { timeZone: tz(), hour: "2-digit", hour12: false }) % 24;
const fmt = (iso: string | number) => new Date(iso).toLocaleDateString("en-IN", { timeZone: tz(), day: "numeric", month: "short" });
const ACTIONABLE = new Set(["job", "scholarship", "event", "question"]);

export interface Digest { today: Reminder[]; upcoming: Memory[]; forgotten: Memory[] }
export function buildDigest(now = Date.now()): Digest {
  const { memories, reminders } = db();
  const dayEnd = now + (24 * 60 - localMinutes(now)) * 60_000; // start of the next local day
  const today = reminders.filter((r) => !r.done && r.due <= dayEnd && r.due >= now - 36 * 36e5); // today's, plus anything recently overdue
  const upcoming = memories.filter((m) => m.status !== "applied" && m.deadline && +new Date(m.deadline) >= now - DAY / 2 && +new Date(m.deadline) <= now + 3 * DAY).sort((a, b) => +new Date(a.deadline!) - +new Date(b.deadline!));
  const seen = new Set(upcoming.map((m) => m.id));
  const forgotten = memories.filter((m) => !seen.has(m.id) && m.status !== "applied" && !m.lastSurfacedAt && now - +new Date(m.savedAt) >= 7 * DAY && !(m.deadline && +new Date(m.deadline) < now))
    .sort((a, b) => Number(ACTIONABLE.has(b.kind ?? "")) - Number(ACTIONABLE.has(a.kind ?? "")) || +new Date(a.savedAt) - +new Date(b.savedAt)).slice(0, 2);
  return { today, upcoming, forgotten };
}
export function digestText(d: Digest, now = Date.now()): string | null {
  if (!d.today.length && !d.upcoming.length && !d.forgotten.length) return null;
  const L: string[] = ["🌰 Good morning — here's what Acorn is holding for you"];
  if (d.upcoming.length) { L.push("", "⏰ Deadlines closing in"); d.upcoming.forEach((m) => { const n = Math.ceil((+new Date(m.deadline!) - now) / DAY); L.push(`• ${m.title} — ${fmt(m.deadline!)} (${n <= 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`})${m.action ? `\n   → ${m.action}` : ""}`); }); }
  const rest = d.today.filter((r) => !d.upcoming.some((m) => r.memoryId === m.id));
  if (rest.length) { L.push("", "🔔 Reminders for today"); rest.forEach((r) => L.push(`• ${r.title}`)); }
  if (d.forgotten.length) { L.push("", "💭 You saved these a while ago and haven't looked since"); d.forgotten.forEach((m) => L.push(`• ${m.title} (saved ${fmt(m.savedAt)})${m.action ? `\n   → ${m.action}` : m.description ? `\n   ${m.description.slice(0, 110)}` : ""}`)); }
  return L.join("\n");
}
export function markSurfaced(ms: Memory[]) { const t = new Date().toISOString(); ms.forEach((m) => (m.lastSurfacedAt = t)); persist(); }
