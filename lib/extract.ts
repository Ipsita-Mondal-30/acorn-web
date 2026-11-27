import { Memory, Source, ContentType } from "./types";
import { TOPICS } from "./topics";

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
/** Extract the first explicit deadline-like date ("by 30 Nov", "deadline: 5 December 2026"). Never invents a date. */
export function extractDeadline(text: string): string | null {
  const m = text.match(/(?:deadline|last date|apply by|closes?(?: on)?|ends?(?: on)?|due(?: on| by)?|by|before|until|till)\s*:?\s*(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+(\d{4}))?/i)
    || text.match(/(?:deadline|last date|apply by|closes?(?: on)?|ends?(?: on)?|due(?: on| by)?|by|before|until|till)\s*:?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/i);
  if (!m) return null;
  const numFirst = /^\d/.test(m[1]);
  const day = +(numFirst ? m[1] : m[2]);
  const mon = MONTHS.indexOf((numFirst ? m[2] : m[1]).toLowerCase().slice(0, 3));
  const now = new Date();
  let year = m[3] ? +m[3] : now.getFullYear();
  let d = new Date(year, mon, day, 18, 0);
  if (!m[3] && +d < +now - 864e5) d = new Date(year + 1, mon, day, 18, 0);
  return d.toISOString();
}
export function extractCompanies(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/\b(?:at|@|with)\s+((?:[A-Z][\w&.]+)(?:\s+[A-Z][\w&.]+){0,2})/g)) out.add(m[1]);
  for (const m of text.matchAll(/\b((?:[A-Z][\w&]+\s){1,2}(?:Technologies|Labs|Analytics|Systems|Solutions|Pvt|Ltd|Inc))\b/g)) out.add(m[1].trim());
  return [...out].slice(0, 3);
}
export function sentences(text: string): string[] {
  return text.split(/\n+|(?<=[.!?])\s+/).map((s) => s.replace(/^[-•*\d.)\s]+/, "").trim()).filter((s) => s.length > 3);
}
export function guessSource(url: string | undefined, fallback: Source): Source {
  if (!url) return fallback;
  if (/instagram\./i.test(url)) return "Instagram";
  if (/linkedin\./i.test(url)) return "LinkedIn";
  if (/whatsapp\./i.test(url)) return "WhatsApp";
  if (/youtu/i.test(url)) return "YouTube";
  return "Web";
}
export function buildMemory(p: { title?: string; content: string; url?: string; source?: Source; type?: ContentType }): Memory {
  const content = p.content.trim();
  const source = p.source ?? guessSource(p.url, p.url ? "Web" : "Note");
  const pts = sentences(content);
  const title = (p.title?.trim() || pts[0] || p.url || "Untitled").slice(0, 90);
  const topics = Object.keys(TOPICS).filter((k) => TOPICS[k].re.test(title + " " + content));
  return {
    id: "m-" + Date.now() + Math.random().toString(36).slice(2, 5),
    title, description: (pts[0] || content).slice(0, 140), content, source,
    type: p.type ?? (p.url ? "link" : "note"), savedAt: new Date().toISOString(),
    tags: topics.map((t) => TOPICS[t].label), topics, companies: extractCompanies(content),
    deadline: extractDeadline(content), url: p.url, points: pts.slice(0, 5), status: "saved",
  };
}
