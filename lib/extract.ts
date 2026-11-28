import { Memory, Source, ContentType, Reminder } from "./types";
import { TOPICS } from "./topics";

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DAY = 864e5;
const sod = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
const KW = "(?:deadline|last date|apply by|closes?(?: on)?|ends?(?: on)?|due(?: on| by)?|by|before|until|till)";

/** Extract a deadline stated in the text (absolute "30 Nov", "15/12/2026" or relative "2 days left"). Never invents one. */
export function extractDeadline(text: string, now = Date.now()): string | null {
  const at = (days: number) => new Date(sod(now) + days * DAY + 18 * 36e5).toISOString();
  let m = text.match(new RegExp(`${KW}\\s*:?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:,?\\s+(\\d{4}))?`, "i"))
    || text.match(new RegExp(`${KW}\\s*:?\\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?`, "i"));
  if (m) {
    const numFirst = /^\d/.test(m[1]); const day = +(numFirst ? m[1] : m[2]); const mon = MONTHS.indexOf((numFirst ? m[2] : m[1]).toLowerCase().slice(0, 3));
    const year = m[3] ? +m[3] : new Date(now).getFullYear(); let d = new Date(year, mon, day, 18, 0);
    if (!m[3] && +d < now - DAY) d = new Date(year + 1, mon, day, 18, 0);
    return d.toISOString();
  }
  m = text.match(new RegExp(`${KW}\\s*:?\\s*(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{2,4})`, "i")); // India: dd/mm/yyyy
  if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, +m[2] - 1, +m[1], 18, 0).toISOString(); }
  const ctx = /deadline|apply|application|last date|closes|closing|ends|register|registration|due|hurry|hiring|opening/i.test(text);
  if (ctx) {
    if ((m = text.match(/(\d+)\s*days?\s*(?:left|remaining|to go)/i)) || (m = text.match(/(?:in|within|ends in|closes in|closing in|deadline in)\s*(\d+)\s*days?/i))) return at(+m[1]);
    if ((m = text.match(/(?:last date|deadline|ends?|closes?|closing|due|apply)\s*(?:is|on|by)?\s*:?\s*(today|tomorrow)/i))) return at(m[1].toLowerCase() === "today" ? 0 : 1);
    if (/\d+\s*hours?\s*left/i.test(text)) return at(0);
  }
  return null;
}

/** Reminder policy for a memory with a deadline: heads-up now if <=2 days away, plus 9am the day before and the day of. */
export function remindersForMemory(m: Memory, now = Date.now()): Omit<Reminder, "id" | "done">[] {
  if (!m.deadline) return [];
  const dl = +new Date(m.deadline); const left = Math.round((sod(dl) - sod(now)) / DAY);
  if (left < 0) return [];
  const label = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);
  const out: Omit<Reminder, "id" | "done">[] = [];
  if (left <= 2) out.push({ title: `Deadline ${label(left)}: ${m.title}`, due: now + 3000, memoryId: m.id, auto: true });
  for (const back of [1, 0]) {
    const due = sod(dl) - back * DAY + 9 * 36e5;
    if (due > now + 60_000) out.push({ title: `Deadline ${label(back)}: ${m.title}`, due, memoryId: m.id, auto: true });
  }
  return out;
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
export function buildMemory(p: { title?: string; content: string; url?: string; source?: Source; type?: ContentType }, now = Date.now()): Memory {
  const content = p.content.trim().slice(0, 20000);
  const source = p.source ?? guessSource(p.url, p.url ? "Web" : "Note");
  const pts = sentences(content);
  const title = (p.title?.trim() || pts[0] || p.url || "Untitled").slice(0, 120);
  const topics = Object.keys(TOPICS).filter((k) => TOPICS[k].re.test(title + " " + content.slice(0, 3000)));
  return {
    id: "m-" + now + Math.random().toString(36).slice(2, 6),
    title, description: (pts[0] || content).slice(0, 160), content, source,
    type: p.type ?? (source === "YouTube" || source === "Instagram" ? "video" : p.url ? "link" : "note"), savedAt: new Date(now).toISOString(),
    tags: topics.map((t) => TOPICS[t].label), topics, companies: extractCompanies(content),
    deadline: extractDeadline(title + ". " + content, now), url: p.url, points: pts.slice(0, 5), status: "saved",
  };
}
