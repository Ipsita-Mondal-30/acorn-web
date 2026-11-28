import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
// Whisper speech-to-text. OPENAI_API_KEY -> OpenAI's whisper-1; WHISPER_URL -> any OpenAI-compatible server (e.g. a local faster-whisper).
const PROMPT = "Hey Acorn. Hinglish and English. React, JavaScript, SQL, API, system design, DSA, LinkedIn, Instagram, YouTube, deadline, internship, reminder, quiz.";
export async function POST(req: Request) {
  const key = process.env.OPENAI_API_KEY, base = (process.env.WHISPER_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  if (!key && !process.env.WHISPER_URL) return NextResponse.json({ error: "Whisper is not configured (set OPENAI_API_KEY or WHISPER_URL)" }, { status: 503 });
  let file: File | null = null;
  try { file = (await req.formData()).get("audio") as File | null; } catch { return NextResponse.json({ error: "Expected multipart audio" }, { status: 400 }); }
  if (!file || typeof file === "string") return NextResponse.json({ error: "audio missing" }, { status: 400 });
  if (file.size > 20 * 1024 * 1024) return NextResponse.json({ error: "audio too large" }, { status: 413 });
  if (file.size < 2500) return NextResponse.json({ text: "" }); // too short to contain speech
  const out = new FormData();
  out.append("file", file, "audio.webm"); out.append("model", process.env.WHISPER_MODEL || "whisper-1"); out.append("response_format", "json"); out.append("prompt", PROMPT);
  try {
    const r = await fetch(`${base}/audio/transcriptions`, { method: "POST", headers: key ? { Authorization: `Bearer ${key}` } : {}, body: out });
    if (!r.ok) return NextResponse.json({ error: `Whisper error ${r.status}` }, { status: 502 });
    const j = await r.json(); return NextResponse.json({ text: String(j.text ?? "").trim() });
  } catch { return NextResponse.json({ error: "Whisper unreachable" }, { status: 502 }); }
}
