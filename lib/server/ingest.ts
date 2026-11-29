// Turns anything you throw at Acorn (screenshot, PDF, link, forwarded text) into a structured memory.
// Claude reads the content; nothing is invented — if no key is set the item is stored as-is and flagged.
import { Memory, Kind, Source } from "../types";
import { buildMemory } from "../extract";
import { db, addMemory } from "./db";
import { claude, parseJson, llmOn } from "./claude";
import { saveFile, sha256 } from "./files";

export interface IngestResult { ok: boolean; memory?: Memory; duplicate?: boolean; error?: string; note?: string }
interface Extracted { title?: string; kind?: Kind; summary?: string; key_points?: string[]; deadline?: string | null; company?: string | null; source?: string; action?: string; full_text?: string }

const KINDS: Kind[] = ["job", "scholarship", "event", "concept", "question", "article", "idea", "other"];
const SOURCES: Source[] = ["Instagram", "LinkedIn", "WhatsApp", "Web", "PDF", "Screenshot", "YouTube", "Note"];
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: process.env.TZ || "Asia/Kolkata" });

const PROMPT = (what: string) => `You are the memory engine of Acorn, a personal assistant for a student/job-seeker in India. The user saved ${what} and will forget it. Read it and return ONLY a JSON object:
{"title": short descriptive title (max 90 chars, include company/topic),
 "kind": one of ${KINDS.join("|")},
 "summary": 1-2 sentences, what this is and why it matters,
 "key_points": up to 5 short bullet strings taken from the content,
 "deadline": "YYYY-MM-DD" if the content states a last date / deadline / "N days left" / event date (today is ${today()}; compute relative dates from today), else null,
 "company": company or organisation name or null,
 "source": best guess of where it came from: ${SOURCES.join("|")},
 "action": the single next step for the user, e.g. "Apply on the company site before 1 Dec" or "Revise before your interview" or null,
 "full_text": all meaningful text you can read, verbatim (max 3000 chars)}
Rules: never invent dates, names or facts that are not in the content. If something is unreadable use null. Hindi/Hinglish text stays as written.`;

function fromExtracted(x: Extracted, base: { url?: string; source: Source; via: Memory["via"]; type: Memory["type"]; fileId?: string; hash?: string }): Memory {
  const text = [x.full_text, x.summary].filter(Boolean).join("\n").trim() || x.title || "Untitled";
  const src = SOURCES.includes(x.source as Source) && x.source !== "Web" && x.source !== "Note" ? (x.source as Source) : base.source;
  const m = buildMemory({ title: x.title, content: text, url: base.url, source: src, type: base.type });
  const dl = x.deadline && /^\d{4}-\d{2}-\d{2}$/.test(x.deadline) ? new Date(x.deadline + "T09:00:00") : null;
  const ok = dl && !isNaN(+dl) && +dl > Date.now() - 864e5 && +dl < Date.now() + 2 * 365 * 864e5;
  if (ok) m.deadline = dl!.toISOString();
  if (x.summary) m.description = x.summary.slice(0, 200);
  if (x.key_points?.length) m.points = x.key_points.slice(0, 5).map(String);
  if (x.company && !m.companies.includes(x.company)) m.companies.unshift(x.company);
  m.kind = KINDS.includes(x.kind as Kind) ? x.kind : "other"; m.action = x.action || undefined;
  m.via = base.via; m.fileId = base.fileId; m.hash = base.hash;
  return m;
}

export async function ingestFile(buf: Buffer, mime: string, via: Memory["via"], filename = ""): Promise<IngestResult> {
  const isPdf = mime === "application/pdf";
  if (!isPdf && !/^image\/(jpeg|png|webp|gif)$/.test(mime)) return { ok: false, error: `Unsupported file type (${mime || "unknown"}). Send a screenshot/photo (JPG, PNG, WebP) or a PDF.` };
  if (buf.length > 5 * 1024 * 1024) return { ok: false, error: "That file is over 5 MB. Send a smaller screenshot (the Acorn web page shrinks images automatically)." };
  const hash = sha256(buf);
  const dup = db().memories.find((m) => m.hash === hash);
  if (dup) return { ok: true, memory: dup, duplicate: true };
  const fileId = saveFile(buf, mime);
  const base = { source: (isPdf ? "PDF" : "Screenshot") as Source, via, type: (isPdf ? "pdf" : "image") as Memory["type"], fileId, hash };
  if (!llmOn()) {
    const m = buildMemory({ title: filename.replace(/\.[a-z0-9]+$/i, "") || (isPdf ? "PDF" : "Screenshot") + " " + today(), content: "(Text not read — set ANTHROPIC_API_KEY so Claude can read this file.)", source: base.source, type: base.type });
    Object.assign(m, { kind: "other" as Kind, via, fileId, hash });
    return { ok: true, memory: addMemory(m).memory, note: "Saved the file, but I can't read it without ANTHROPIC_API_KEY." };
  }
  try {
    const block = isPdf ? { type: "document", source: { type: "base64", media_type: mime, data: buf.toString("base64") } } : { type: "image", source: { type: "base64", media_type: mime, data: buf.toString("base64") } };
    const out = await claude([block, { type: "text", text: PROMPT(isPdf ? "a PDF document" : "a screenshot/photo from their phone or computer") }], { max: 1800 });
    const x = parseJson<Extracted>(out);
    if (!x) throw new Error("Claude returned an unreadable answer");
    return { ok: true, memory: addMemory(fromExtracted(x, base)).memory };
  } catch (e) { return { ok: false, error: "Couldn't read this file: " + (e as Error).message }; }
}

/* ---- links & pasted/forwarded text ---- */
const PRIVATE = /^(localhost|.*\.local|.*\.internal|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i;
export function safeUrl(u: string): URL | null {
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) && !PRIVATE.test(x.hostname) ? x : null; } catch { return null; }
}
async function fetchPage(url: URL): Promise<{ title: string; text: string } | null> {
  try {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; AcornBot/1.0)", accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(10_000) });
    if (!r.ok || !/html|text/.test(r.headers.get("content-type") || "")) return null;
    const html = (await r.text()).slice(0, 1_500_000);
    const og = (n: string) => html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']*)["']`, "i"))?.[1] ?? "";
    const title = (og("og:title") || html.match(/<title[^>]*>([^<]*)/i)?.[1] || "").trim();
    const body = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&amp;|&#\d+;/g, " ").replace(/\s+/g, " ").trim();
    return { title, text: [og("og:description"), body].filter(Boolean).join("\n").slice(0, 6000) };
  } catch { return null; }
}
const guess = (u?: string): Source => /instagram\./i.test(u || "") ? "Instagram" : /linkedin\./i.test(u || "") ? "LinkedIn" : /youtu\.?be/i.test(u || "") ? "YouTube" : u ? "Web" : "Note";

export async function ingestText(input: { text?: string; url?: string; title?: string }, via: Memory["via"]): Promise<IngestResult> {
  const text = (input.text || "").trim(); let url = input.url?.trim() || text.match(/https?:\/\/\S+/)?.[0];
  if (url) { url = url.replace(/[)\].,]+$/, ""); const dup = db().memories.find((m) => m.url === url); if (dup) return { ok: true, memory: dup, duplicate: true }; }
  let title = input.title || "", body = text, note: string | undefined;
  if (url) {
    const u = safeUrl(url);
    if (!u) return { ok: false, error: "I can't open that link." };
    const page = await fetchPage(u);
    if (page && page.text.length > 80) { title = title || page.title; body = [text.replace(url, "").trim(), page.text].filter(Boolean).join("\n"); }
    else note = "This site needs a login, so I only saved the link. Open the post in your browser and press Option+Shift+A (Acorn extension) to capture its content.";
  }
  if (!body && !url) return { ok: false, error: "Nothing to save." };
  const base = { url, source: guess(url) === "Web" && !url ? "Note" as Source : guess(url), via, type: (url ? "link" : "note") as Memory["type"] };
  if (llmOn() && body.length > 40) {
    try {
      const x = parseJson<Extracted>(await claude(`${PROMPT("a link/post/message")}\n\nTitle: ${title}\nURL: ${url ?? "none"}\nContent:\n${body.slice(0, 6000)}`, { max: 1500 }));
      if (x) return { ok: true, memory: addMemory(fromExtracted(x, base)).memory, note };
    } catch { /* fall through to rule-based */ }
  }
  const m = buildMemory({ title: title || undefined, content: body || url || "", url, source: base.source, type: base.type });
  m.via = via; m.kind = "other";
  return { ok: true, memory: addMemory(m).memory, note };
}
