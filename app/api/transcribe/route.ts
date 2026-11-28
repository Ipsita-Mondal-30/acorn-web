import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
// Optional self-hosted Whisper (no third-party key): WHISPER_URL points at any OpenAI-compatible /v1/audio/transcriptions server, e.g. faster-whisper-server.
const PROMPT = "Hey Acorn. Hinglish and English. React, JavaScript, SQL, API, system design, DSA, LinkedIn, Instagram, YouTube, deadline, internship, reminder, quiz.";
export async function POST(req: Request) {
  const base = (process.env.WHISPER_URL || "").replace(/\/$/, "");
  if (!base) return NextResponse.json({ error: "Self-hosted Whisper is not configured (set WHISPER_URL); using browser speech recognition instead" }, { status: 503 });
  let file: File | null = null;
  try { file = (await req.formData()).get("audio") as File | null; } catch { return NextResponse.json({ error: "Expected multipart audio" }, { status: 400 }); }
  if (!file || typeof file === "string") return NextResponse.json({ error: "audio missing" }, { status: 400 });
  if (file.size > 20 * 1024 * 1024) return NextResponse.json({ error: "audio too large" }, { status: 413 });
  if (file.size < 2500) return NextResponse.json({ text: "" }); // too short to contain speech
  const out = new FormData();
  out.append("file", file, "audio.webm"); out.append("model", process.env.WHISPER_MODEL || "whisper-1"); out.append("response_format", "json"); out.append("prompt", PROMPT);
  try {
    const r = await fetch(`${base}/audio/transcriptions`, { method: "POST", body: out });
    if (!r.ok) return NextResponse.json({ error: `Whisper error ${r.status}` }, { status: 502 });
    const j = await r.json(); return NextResponse.json({ text: String(j.text ?? "").trim() });
  } catch { return NextResponse.json({ error: "Whisper unreachable" }, { status: 502 }); }
}
