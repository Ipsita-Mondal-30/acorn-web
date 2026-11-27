import { NextResponse } from "next/server";

// Server-side only: the API key never reaches the browser.
const key = () => process.env.ANTHROPIC_API_KEY;

export async function GET() { return NextResponse.json({ available: !!key() }); }

export async function POST(req: Request) {
  if (!key()) return NextResponse.json({ error: "LLM not configured" }, { status: 503 });
  let body: { query?: string; lang?: string; memories?: { title: string; source: string; savedAt: string; deadline: string | null; content: string }[]; draft?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad JSON" }, { status: 400 }); }
  if (!body.query || !Array.isArray(body.memories) || body.query.length > 1000 || body.memories.length > 8) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const ctx = body.memories.map((m, i) => `[${i + 1}] ${m.title} | source: ${m.source} | saved: ${m.savedAt.slice(0, 10)} | deadline: ${m.deadline?.slice(0, 10) ?? "none"}\n${m.content}`).join("\n\n");
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key()!, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 400,
        system: "You are Acorn, a warm voice assistant. Answer ONLY from the saved memories provided. If the memories do not contain the answer, say you don't have it saved — never invent facts, dates or companies. Name the source of each fact (title and app). Match the user's language: English, Hindi or Hinglish (Roman script); keep technical terms like React, SQL, API in English. Keep it under 70 words, speakable, end with one short follow-up question.",
        messages: [{ role: "user", content: `User asked: ${body.query}\n\nSaved memories:\n${ctx}\n\nDraft answer from the rule-based engine (verify against memories, improve phrasing): ${body.draft ?? ""}` }],
      }),
    });
    if (!r.ok) return NextResponse.json({ error: "LLM error " + r.status }, { status: 502 });
    const j = await r.json(); const text = j.content?.find((c: { type: string }) => c.type === "text")?.text;
    return NextResponse.json({ text });
  } catch { return NextResponse.json({ error: "LLM unreachable" }, { status: 502 }); }
}
