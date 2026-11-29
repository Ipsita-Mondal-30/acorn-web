import { db, addMemory, addReminder } from "./db";
import { respond, Ctx, Reply } from "../engine";
import { PageCtx } from "../types";

async function llmPhrase(text: string, reply: Reply, memories: { title: string; source: string; savedAt: string; deadline: string | null; content: string }[]): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY; if (!key || !memories.length) return null;
  const ctx = memories.map((m, i) => `[${i + 1}] ${m.title} | source: ${m.source} | saved: ${m.savedAt.slice(0, 10)} | deadline: ${m.deadline?.slice(0, 10) ?? "none"}\n${m.content}`).join("\n\n");
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 400,
        system: "You are Acorn, a warm voice assistant. Answer ONLY from the saved memories provided. If they don't contain the answer, say you don't have it saved — never invent facts, dates or companies. Name the source of each fact. Match the user's language (English, Hindi or Hinglish in Roman script); keep technical terms like React, SQL, API in English. Under 70 words, speakable, end with one short follow-up question.",
        messages: [{ role: "user", content: `User asked: ${text}\n\nSaved memories:\n${ctx}\n\nDraft from the rule engine (verify and improve phrasing): ${reply.text}` }] }) });
    if (!r.ok) return null; const j = await r.json(); return j.content?.find((c: { type: string }) => c.type === "text")?.text ?? null;
  } catch { return null; }
}

// Read text (and any deadline wording) out of a screenshot with Claude vision.
async function ocrScreenshot(dataUrl: string): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY; if (!key) return null;
  const m = /^data:(image\/(?:jpeg|png));base64,(.+)$/.exec(dataUrl); if (!m) return null;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 900,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: m[1], data: m[2] } },
          { type: "text", text: "Transcribe the meaningful text visible in this screenshot of a web page (post, job listing, problem statement, video title/description). Keep dates, deadlines and 'N days left' wording exactly as shown. Output only the transcription, no commentary. If there is no readable text, output nothing." } ] }] }) });
    if (!r.ok) return null; const j = await r.json();
    return (j.content?.find((c: { type: string }) => c.type === "text")?.text ?? "").trim() || null;
  } catch { return null; }
}


export interface AskInput { text: string; ctx?: Ctx; page?: PageCtx; screenshot?: string }
/** Runs one utterance through the intent engine, applies its effects, and (optionally) lets Claude phrase the answer. */
export async function runAsk(b: AskInput) {
  const text = b.text.trim().slice(0, 2000);
  const p = b.page;
  const page = p && typeof p.url === "string" ? { url: p.url.slice(0, 1000), title: String(p.title ?? "").slice(0, 300), text: String(p.text ?? "").slice(0, 12000), selection: String(p.selection ?? "").slice(0, 12000), timestamp: typeof p.timestamp === "number" ? p.timestamp : undefined } : undefined;
  let screenshotRead = false;
  if (page && typeof b.screenshot === "string" && b.screenshot.length < 8_000_000 && (/save|remember|yaad|rakh|screenshot/i.test(text) || (page.text ?? "").length < 300)) {
    const t = await ocrScreenshot(b.screenshot);
    if (t) { screenshotRead = true; page.text = `${page.text ?? ""}\n\n[Text read from screenshot]\n${t}`.trim().slice(0, 12000); }
  }
  const d = db();
  let reply = respond(text, b.ctx ?? {}, { memories: d.memories, reminders: d.reminders, page });
  const navigate: string[] = [];
  for (const e of reply.effects ?? []) {
    if (e.type === "addMemory") addMemory({ ...e.memory, via: "extension" });
    else if (e.type === "addReminder") addReminder({ title: e.title, due: e.due, memoryId: e.memoryId });
    else if (e.type === "navigate") navigate.push(e.href);
  }
  if (reply.cards?.length && !reply.exact && !/^(You already saved|Yeh aap)/.test(reply.text) && !(reply.effects ?? []).some((e) => e.type === "addMemory")) {
    const ms = reply.cards.map((id) => d.memories.find((m) => m.id === id)).filter(Boolean) as typeof d.memories;
    const t = await llmPhrase(text, reply, ms.map((m) => ({ title: m.title, source: m.source, savedAt: m.savedAt, deadline: m.deadline, content: m.content.slice(0, 1200) })));
    if (t) reply = { ...reply, text: t, say: t };
  }
  const cardInfo = (reply.cards ?? []).map((id) => d.memories.find((m) => m.id === id)).filter(Boolean).map((m) => ({ id: m!.id, title: m!.title, source: m!.source, url: m!.url }));
  return { screenshotRead, reply: { ...reply, effects: undefined, exact: undefined }, navigate, cardInfo };
}
