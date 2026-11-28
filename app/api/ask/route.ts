import { NextResponse } from "next/server";
import { db, addMemory, addReminder } from "@/lib/server/db";
import { respond, Ctx, Reply } from "@/lib/engine";
import { PageCtx } from "@/lib/types";
export const dynamic = "force-dynamic";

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

export async function POST(req: Request) {
  let b: { text?: string; ctx?: Ctx; page?: PageCtx };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Bad JSON" }, { status: 400 }); }
  const text = (b.text ?? "").toString().trim().slice(0, 2000);
  if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });
  const page = b.page && typeof b.page.url === "string" ? { url: b.page.url.slice(0, 1000), title: String(b.page.title ?? "").slice(0, 300), text: String(b.page.text ?? "").slice(0, 12000), selection: String(b.page.selection ?? "").slice(0, 12000), timestamp: typeof b.page.timestamp === "number" ? b.page.timestamp : undefined } : undefined;
  const d = db();
  let reply = respond(text, b.ctx ?? {}, { memories: d.memories, reminders: d.reminders, page });
  const navigate: string[] = [];
  for (const e of reply.effects ?? []) {
    if (e.type === "addMemory") addMemory(e.memory);
    else if (e.type === "addReminder") addReminder({ title: e.title, due: e.due, memoryId: e.memoryId });
    else if (e.type === "navigate") navigate.push(e.href);
  }
  if (reply.cards?.length && !(reply.effects ?? []).some((e) => e.type === "addMemory")) {
    const ms = reply.cards.map((id) => d.memories.find((m) => m.id === id)).filter(Boolean) as typeof d.memories;
    const t = await llmPhrase(text, reply, ms.map((m) => ({ title: m.title, source: m.source, savedAt: m.savedAt, deadline: m.deadline, content: m.content.slice(0, 1200) })));
    if (t) reply = { ...reply, text: t, say: t };
  }
  const cards = (reply.cards ?? []).map((id) => d.memories.find((m) => m.id === id)).filter(Boolean).map((m) => ({ id: m!.id, title: m!.title, source: m!.source, url: m!.url }));
  return NextResponse.json({ reply: { ...reply, effects: undefined }, navigate, cardInfo: cards });
}
