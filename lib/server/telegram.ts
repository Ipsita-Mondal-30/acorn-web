// Telegram bot = Acorn on your phone. Forward a screenshot, a post, a link or a note and it's saved;
// ask it questions; and it's where reminders and the morning digest arrive as real push notifications.
// Uses long polling, so it works from localhost with only a bot token (no public URL needed).
import { db, meta, persist } from "./db";
import { ingestFile, ingestText, IngestResult } from "./ingest";
import { runAsk } from "./ask";
import { buildDigest, digestText, markSurfaced } from "./digest";
import { Ctx } from "../engine";

const API = () => (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/$/, "");
const TOKEN = () => process.env.TELEGRAM_BOT_TOKEN || "";
const g = globalThis as unknown as { __acornTg?: { running: boolean; username?: string; ctx: Record<number, Ctx> } };
const state = () => (g.__acornTg ??= { running: false, ctx: {} });

async function call<T = unknown>(method: string, body?: unknown, timeout = 15_000): Promise<T> {
  const r = await fetch(`${API()}/bot${TOKEN()}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}), signal: AbortSignal.timeout(timeout) });
  const j = await r.json(); if (!j.ok) throw new Error(`Telegram ${method}: ${j.description || r.status}`); return j.result as T;
}
export const tgConfigured = () => !!TOKEN();
export const tgPaired = () => !!meta().tgChat;
export function pairing() { const m = meta(); if (!m.tgCode) { m.tgCode = Math.random().toString(36).slice(2, 8).toUpperCase(); persist(); } return { code: m.tgCode, username: state().username, paired: !!m.tgChat }; }

export async function tgSend(text: string, chat = meta().tgChat): Promise<boolean> {
  if (!TOKEN() || !chat) return false;
  try { for (let i = 0; i < text.length; i += 3900) await call("sendMessage", { chat_id: chat, text: text.slice(i, i + 3900), disable_web_page_preview: true }); return true; }
  catch (e) { console.error("[acorn] telegram send failed:", (e as Error).message); return false; }
}

const fmtDl = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: process.env.TZ || "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
function describe(r: IngestResult): string {
  if (!r.ok || !r.memory) return `⚠️ ${r.error ?? "Couldn't save that."}`;
  const m = r.memory; const L: string[] = [r.duplicate ? "ℹ️ Already saved:" : "✅ Saved:", `${m.title}`];
  const bits = [m.kind && m.kind !== "other" ? m.kind : "", m.source].filter(Boolean).join(" · "); if (bits) L.push(bits);
  if (m.description && m.description !== m.title) L.push("", m.description.slice(0, 220));
  if (m.deadline) L.push("", `⏰ Deadline: ${fmtDl(m.deadline)} — I'll remind you.`);
  if (m.action) L.push(`→ ${m.action}`);
  if (r.note) L.push("", `ℹ️ ${r.note}`);
  return L.join("\n");
}
async function download(fileId: string): Promise<Buffer> {
  const f = await call<{ file_path: string }>("getFile", { file_id: fileId });
  const r = await fetch(`${API()}/file/bot${TOKEN()}/${f.file_path}`, { signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error("download failed " + r.status); return Buffer.from(await r.arrayBuffer());
}
const ASK = /(\?\s*$|^(did|have|do|does|what|which|when|where|who|how|show|find|any|anything|list|remind|save|quiz|explain|summari[sz]e|kya|kal|aaj|mujhe|maine|batao|dikhao)\b)/i;

interface TgMsg { chat: { id: number }; text?: string; caption?: string; photo?: { file_id: string; file_size?: number }[]; document?: { file_id: string; mime_type?: string; file_name?: string; file_size?: number } }
export async function handleMessage(msg: TgMsg) {
  const chat = msg.chat.id, text = (msg.text ?? msg.caption ?? "").trim(), m = meta();
  const reply = (t: string) => tgSend(t, chat);
  if (/^\/start\b/i.test(text)) {
    const code = text.split(/\s+/)[1]?.toUpperCase();
    if (m.tgChat && m.tgChat !== chat) return;
    if (m.tgChat === chat) return await reply("You're already connected. Send me screenshots, posts, links or notes — or ask “what's due this week?”");
    if (code && code === pairing().code) { m.tgChat = chat; persist(); return await reply("🌰 Connected! From now on:\n• Forward or send any screenshot, post, link or note and I'll save it.\n• I'll message you before deadlines and every morning.\n• Ask me things like “did I save anything about sliding window?”\n\n/today shows what's due. /help lists commands."); }
    return await reply("Send /start followed by the pairing code shown in Acorn → Settings.");
  }
  if (m.tgChat && m.tgChat !== chat) return; // someone else's chat: stay silent
  if (m.tgChat !== chat) return await reply("This Acorn isn't paired with this chat. Open Acorn → Settings to get your pairing code, then send /start CODE.");
  try {
    if (msg.photo?.length) { const p = msg.photo[msg.photo.length - 1]; return await reply(describe(await ingestFile(await download(p.file_id), "image/jpeg", "telegram"))); }
    if (msg.document) {
      const d = msg.document; const mime = d.mime_type || "";
      if (!/^(image\/|application\/pdf)/.test(mime)) return await reply("I can read screenshots/photos and PDFs. Send one of those, or paste the text.");
      if ((d.file_size ?? 0) > 5 * 1024 * 1024) return await reply("That file is over 5 MB — send it as a photo (Telegram compresses it) or a smaller PDF.");
      return await reply(describe(await ingestFile(await download(d.file_id), mime, "telegram", d.file_name)));
    }
    if (!text) return;
    if (/^\/(today|digest|due)\b/i.test(text)) { const d = buildDigest(); return await reply(digestText(d) ?? "Nothing due and nothing forgotten. You're clear ✨"); }
    if (/^\/help\b/i.test(text)) return await reply("Send a screenshot, PDF, link or text → I save it and set deadline reminders.\nAsk: “did I save a question on binary search?”, “anything due tomorrow?”, “quiz me”.\n/today — what's due and what you've forgotten.");
    if (/^https?:\/\/\S+$/i.test(text) || (!ASK.test(text) && text.length > 25)) return await reply(describe(await ingestText({ text }, "telegram")));
    const s = state(); const r = await runAsk({ text, ctx: s.ctx[chat] });
    s.ctx[chat] = r.reply.ctx; return await reply(r.reply.text);
  } catch (e) { console.error("[acorn] telegram handler:", e); reply("⚠️ Something went wrong saving that. Try again in a moment."); }
}

export async function startTelegram() {
  const s = state(); if (s.running || !TOKEN()) return; s.running = true;
  try { s.username = (await call<{ username: string }>("getMe")).username; } catch (e) { console.error("[acorn] telegram token rejected:", (e as Error).message); s.running = false; return; }
  const p = pairing(); console.log(p.paired ? `[acorn] Telegram bot @${s.username} connected.` : `[acorn] Telegram: open @${s.username} and send  /start ${p.code}`);
  (async () => {
    for (;;) {
      try {
        const ups = await call<{ update_id: number; message?: TgMsg }[]>("getUpdates", { offset: (meta().tgOffset ?? 0) + 1, timeout: 25, allowed_updates: ["message"] }, 40_000);
        for (const u of ups) { meta().tgOffset = u.update_id; persist(); if (u.message) await handleMessage(u.message); }
      } catch (e) { console.error("[acorn] telegram poll:", (e as Error).message); await new Promise((r) => setTimeout(r, 5000)); }
    }
  })();
}
export { markSurfaced };
