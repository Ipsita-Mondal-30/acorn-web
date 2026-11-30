import { Memory, Reminder, PageCtx } from "./types";
import { TOPICS, SOURCES, detectTopics } from "./topics";
import { buildMemory, guessSource } from "./extract";
import { CONCEPTS, detectConcepts, relatedByConcept } from "./dsa";

/* ---------- context & reply types ---------- */
export type Pending =
  | { type: "confirmReminder"; title: string; due: number; memoryId?: string }
  | { type: "askWhen"; title: string; memoryId?: string }
  | { type: "askTitle" }
  | { type: "confirmHeard"; text: string };
export interface Ctx { focusId?: string; topic?: string; pending?: Pending }
export type Effect =
  | { type: "addReminder"; title: string; due: number; memoryId?: string }
  | { type: "addMemory"; memory: Memory }
  | { type: "navigate"; href: string };
export interface Reply { text: string; say?: string; cards?: string[]; follow?: [string, string][]; sources?: string[]; ctx: Ctx; effects?: Effect[]; listenAfter?: boolean; exact?: boolean }
export interface World { memories: Memory[]; reminders: Reminder[]; now?: number; page?: PageCtx }

/* ---------- language helpers ---------- */
export const isHinglish = (q: string) =>
  /[ऀ-ॿ]/.test(q) || /\b(mujhe|maine|mera|mere|meri|kal|aaj|dikhao|dikha|batao|bata|kiya|tha|thi|hai|hain|karna|karo|liye|ke|ko|jo|woh|wo|kya|kaun|kab|yaad|dila|dilana|haan|nahi|abhi|wala|waali|kaunse|koi|samjhao|likh)\b/i.test(q);
const YES = /^(yes|yeah|yep|yup|sure|ok|okay|correct|right|haan|han|ha|haa|kar do|laga do|theek|thik|ठीक|हाँ|हां)\b/i;
const NO = /^(no|nope|nah|nahi|nahin|na|cancel|mat|नहीं)\b/i;
const DAY = 864e5;
const fmt = (iso: string | number) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtLong = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long" });
export const fmtDT = (ts: number) => new Date(ts).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
const daysUntil = (iso: string, now: number) => Math.round((startOfDay(+new Date(iso)) - startOfDay(now)) / DAY);
const daysAgo = (iso: string, now: number) => Math.max(0, Math.round((startOfDay(now) - startOfDay(+new Date(iso))) / DAY));
const agoTxt = (n: number) => (n === 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`);
const inTxt = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? `${-n} days ago` : `in ${n} days`);
const cite = (m: Memory) => `${m.title} (${m.source})`;

/* ---------- retrieval ---------- */
const STOP = new Set("the and did any which have what was that find show saved save mujhe maine jo tha kiya dikhao kal ke liye hai karna for about with from hey acorn please ones coming upcoming last week all everything mere meri mera kya woh wo ko ki ka batao bata kar karo hain thi mein are you can could tell give get need want some there this those these opportunities opportunity items explain summarise summarize".split(" "));
export function search(q: string, mems: Memory[], now = Date.now()): Memory[] {
  const topics = detectTopics(q);
  const toks = q.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const srcAsked = Object.keys(SOURCES).filter((k) => SOURCES[k].test(q));
  const lastWeek = /last week|pichle hafte|pichhle hafte/i.test(q), yest = /yesterday/i.test(q);
  return mems
    .map((m) => {
      let s = 0;
      const hay = (m.title + " " + m.description + " " + m.content + " " + m.tags.join(" ") + " " + m.companies.join(" ")).toLowerCase();
      m.topics.forEach((t) => { if (topics.includes(t)) s += 5; });
      if (srcAsked.length) s += srcAsked.includes(m.source) ? 3 : -2;
      const title = m.title.toLowerCase();
      // a word in the title is strong evidence (3); in the body weaker (1.5). Light stemming: cooking→cook, classes→class.
      toks.forEach((w) => { const st = w.length > 5 ? w.replace(/(ing|ed|es|s)$/, "") : w; if (title.includes(st)) s += 3; else if (hay.includes(st)) s += 1.5; });
      const age = daysAgo(m.savedAt, now);
      if (lastWeek && age >= 5 && age <= 10) s += 1.5;
      if (yest && age <= 2) s += 1.5;
      return { m, s };
    })
    .filter((x) => x.s >= 2.5)
    .sort((a, b) => b.s - a.s || +new Date(b.m.savedAt) - +new Date(a.m.savedAt))
    .map((x) => x.m);
}

/* ---------- time parsing ---------- */
export function parseWhen(q: string, now = Date.now()): { due: number; label: string } | null {
  const l = q.toLowerCase(); let day: number | null = null, label = ""; let m: RegExpMatchArray | null;
  if (/day after tomorrow|parso/.test(l)) { day = 2; label = "day after tomorrow"; }
  else if (/tomorrow|\bkal\b|कल/.test(l)) { day = 1; label = "tomorrow"; }
  else if (/today|\baaj\b|आज/.test(l)) { day = 0; label = "today"; }
  else if ((m = l.match(/in (\d+) days?|(\d+) din (?:me|mein)/))) { day = +(m[1] || m[2]); label = `in ${day} days`; }
  else if (/next week/.test(l)) { day = 7; label = "next week"; }
  else if ((m = l.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/))) { const idx = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"].indexOf(m[1]); day = ((idx - new Date(now).getDay() + 7) % 7) || 7; label = "on " + m[0]; }
  let hr: number | null = null;
  if ((m = l.match(/(\d{1,2})(?::(\d\d))?\s*(am|pm|baje)/))) { hr = +m[1] + (m[2] ? +m[2] / 60 : 0); if (m[3] === "pm" && hr < 12) hr += 12; if (m[3] === "am" && hr === 12) hr = 0; if (m[3] === "baje" && hr <= 6) hr += 12; }
  else if (/morning|subah/.test(l)) hr = 9; else if (/evening|shaam/.test(l)) hr = 18; else if (/night|raat/.test(l)) hr = 21; else if (/afternoon|dopahar/.test(l)) hr = 14;
  if (day === null && hr === null) return null;
  if (day === null) day = 0; if (hr === null) hr = 9;
  let due = startOfDay(now) + day * DAY + hr * 36e5;
  if (due < now) { due += DAY; label = label || "tomorrow"; }
  return { due, label };
}

/* ---------- checklist / summary (extractive: only what the user saved) ---------- */
export function checklistFor(m: Memory, now: number): string[] {
  if (m.requirements) return [`Check eligibility: ${m.requirements[0]}`, "Update resume and GitHub/portfolio", `Prepare for: ${m.points[m.points.length - 1]}`, `Submit before ${m.deadline ? fmt(m.deadline) : "the deadline"}`];
  return m.points.map((p) => `Revise: ${p}`);
}

const R = (hi: boolean, en: string, h: string) => (hi ? h : en);
const idsOf = (a: Memory[]) => a.map((m) => m.id);

/* Hindi speech recognition returns Devanagari. Map the common words onto the Latin keywords the intent rules already know,
   so “कल क्या डेडलाइन है?” works exactly like “kal kya deadline hai?”. */
const DEVA: [string, string][] = [["डेडलाइन", "deadline"], ["इंटर्नशिप", "internship"], ["इंटर्न", "internship"], ["स्कॉलरशिप", "scholarship"], ["रिमाइंडर", "reminder"], ["याद दिलाना", "yaad dilana"], ["याद दिला", "yaad dila"], ["याद", "yaad"], ["क्विज़", "quiz"], ["क्विज", "quiz"], ["सेव", "save"], ["बताओ", "batao"], ["बताइए", "batao"], ["दिखाओ", "dikhao"], ["कब तक", "kab tak"], ["अंतिम तारीख", "last date"], ["तारीख", "date"], ["कल", "kal"], ["आज", "aaj"], ["क्या", "kya"], ["कौन", "kaun"], ["कब", "kab"], ["कोई", "koi"], ["कुछ", "kuch"], ["मैंने", "maine"], ["मुझे", "mujhe"], ["मेरा", "mera"], ["मेरे", "mere"], ["मेरी", "meri"], ["लिए", "liye"], ["नौकरी", "job"], ["है", "hai"], ["हैं", "hain"], ["था", "tha"], ["थी", "thi"], ["में", "mein"], ["का", "ka"], ["की", "ki"], ["के", "ke"], ["को", "ko"], ["पर", "par"], ["से", "se"]];
export function romanise(q: string): string {
  if (!/[ऀ-ॿ]/.test(q)) return q;
  let o = q; for (const [d, r] of DEVA) o = o.split(d).join(` ${r} `);
  return o.replace(/\s+/g, " ").trim();
}

/* ---------- main intent router ---------- */
export function respond(input: string, ctx: Ctx, w: World): Reply {
  const now = w.now ?? Date.now();
  const q = romanise(input.replace(/^\s*(hey|hi|ok|okay)[\s,]*(a\s?corn|acorn)[\s,.]*/i, "").trim() || input.trim());
  const l = q.toLowerCase(); const hi = isHinglish(input);
  const mem = (id?: string) => w.memories.find((m) => m.id === id);
  const focus = mem(ctx.focusId);
  const keep: Ctx = { ...ctx, pending: undefined };

  /* pending dialogs */
  const p = ctx.pending;
  if (p?.type === "confirmReminder") {
    if (YES.test(l)) return { text: R(hi, `Done — I’ll remind you: “${p.title}”, ${fmtDT(p.due)}.`, `Ho gaya — yaad dilaungi: “${p.title}”, ${fmtDT(p.due)}.`), ctx: keep, effects: [{ type: "addReminder", title: p.title, due: p.due, memoryId: p.memoryId }], follow: [["Open reminders", "__nav:/reminders"]] };
    if (NO.test(l)) return { text: R(hi, "Okay, I won’t set it.", "Theek hai, nahi lagaungi."), ctx: keep };
  }
  if (p?.type === "askWhen") {
    const t = parseWhen(q, now);
    if (t) return confirmReminder(p.title, t.due, keep, hi, p.memoryId);
    return { text: R(hi, "I didn’t catch the time. Try “tomorrow at 7 pm” or “in 2 days”.", "Time samajh nahi aaya. “Kal shaam 7 baje” ya “2 din mein” bolein."), ctx, listenAfter: true };
  }
  if (p?.type === "askTitle") {
    const t = parseWhen(q, now);
    return t ? confirmReminder(q, t.due, keep, hi) : { text: R(hi, `“${q}” — when should I remind you?`, `“${q}” — kab yaad dilaun?`), ctx: { ...keep, pending: { type: "askWhen", title: q } }, listenAfter: true };
  }
  if (p?.type === "confirmHeard" && YES.test(l)) return respond(p.text, keep, w);

  /* greeting */
  if (/^(hi|hello|hey)?[\s,]*(acorn)?[\s,!.]*$/i.test(q)) return { text: "Hey! I’m Acorn. What would you like to remember today?", ctx: keep, listenAfter: true };

  /* save the page the user is looking at (extension supplies page context) */
  const saveThis = /\b(screen ?shots?|capture|snap)\b/i.test(l) || /\b(save|remember|bookmark|add|store)\b.*\b(this|post|page|video|reel|article|job|question|link|tweet)\b/i.test(l) || /\b(isko|ise|ye|yeh)\b.*\b(save|yaad|rakh)/i.test(l);
  if (saveThis && !/\b(find|search|dikhao|show|did i|kya)\b/i.test(l) && !/save (a )?(note|link)\b/i.test(l)) {
    const pg = w.page;
    if (!pg?.url) return { text: R(hi, "I can only save what you’re looking at from the Acorn browser extension. Here, say “save a note: …” or paste the text.", "Main page tabhi save kar sakti hoon jab Acorn extension se bulao. Yahan “save a note: …” bolein."), ctx: keep };
    const dup = w.memories.find((m) => m.url && m.url === pg.url);
    if (dup) return { text: R(hi, `You already saved this on ${fmt(dup.savedAt)}: “${dup.title}”.`, `Yeh aap ${fmt(dup.savedAt)} ko pehle hi save kar chuke hain: “${dup.title}”.`), cards: [dup.id], sources: [cite(dup)], ctx: { ...keep, focusId: dup.id } };
    const src = guessSource(pg.url, "Web");
    let url = pg.url; if (src === "YouTube" && pg.timestamp && pg.timestamp > 5) url = pg.url.replace(/[&?]t=\d+s?/, "") + (pg.url.includes("?") ? "&" : "?") + "t=" + Math.floor(pg.timestamp);
    const body = (pg.selection?.trim() || pg.text || "").trim();
    const m = buildMemory({ title: pg.title, content: body || pg.title, url, source: src }, now);
    const dl = m.deadline ? daysUntil(m.deadline, now) : null;
    const extra = dl != null && dl >= 0 ? R(hi, ` I found a deadline: ${fmtLong(m.deadline!)} — ${inTxt(dl)}. ${dl <= 2 ? "I’ll remind you right away and again before it closes." : "I’ll remind you the day before."}`, ` Deadline mili: ${fmtLong(m.deadline!)} — ${inTxt(dl)}. ${dl <= 2 ? "Abhi aur deadline se pehle phir yaad dilaungi." : "Ek din pehle yaad dilaungi."}`) : R(hi, " I didn’t see a deadline in it.", " Isme koi deadline nahi dikhi.");
    const cs = detectConcepts(`${m.content.slice(0, 5000)}`, m.title).slice(0, 2);
    let link = "";
    if (cs.length) {
      const rel = relatedByConcept(cs.map((c) => c.id), w.memories, pg.url), nm = cs.map((c) => CONCEPTS[c.id].label).join(" + ");
      link = R(hi, ` Concept: ${nm}.${rel.questions.length ? ` You already have ${rel.questions.length} saved question${rel.questions.length > 1 ? "s" : ""} for it — ask me.` : ""}`, ` Concept: ${nm}.${rel.questions.length ? ` Iske ${rel.questions.length} question pehle se save hain.` : ""}`);
    }
    return { text: R(hi, `Saved “${m.title}” from ${src}.${extra}${link}`, `“${m.title}” ${src} se save ho gaya.${extra}${link}`), ctx: { ...keep, focusId: m.id }, cards: [m.id], sources: [cite(m)], effects: [{ type: "addMemory", memory: m }], follow: [["Remind me tomorrow", "remind me tomorrow"], ["Summarise", "summarise"]] };
  }

  /* “did I save any question for this concept?” — connect a concept to saved practice problems */
  if (/\b(questions?|problems?|practice|apply|exercises?|leetcode|sawal|prashn)\b/i.test(l) && /\b(save|saved|have i|did i|do i have|any|anything|koi|kuch|related|relevant|for|on|about)\b/i.test(l) && !/\b(remind|deadline)\b/i.test(l)) {
    const pg = w.page;
    const said = detectConcepts(q);
    const fromPage = pg ? detectConcepts(`${pg.selection || ""} ${(pg.text || "").slice(0, 6000)}`, pg.title) : [];
    const hits = said.length ? said : fromPage;
    if (hits.length) {
      const ids = hits.map((h) => h.id), label = ids.map((i) => CONCEPTS[i].label).join(" + ");
      const { questions, material } = relatedByConcept(ids, w.memories, said.length ? undefined : pg?.url);
      if (questions.length) {
        const top = questions.slice(0, 4);
        const list = top.map((x) => `“${x.m.title}” (${x.m.source})`).join("; ");
        return { text: R(hi, `Yes — you saved ${questions.length} question${questions.length > 1 ? "s that use" : " that uses"} ${label}: ${list}. Start with “${top[0].m.title}”. ${CONCEPTS[ids[0]].apply}`, `Haan — ${label} ke ${questions.length} question save hain: ${list}. “${top[0].m.title}” se shuru karo. ${CONCEPTS[ids[0]].apply}`), cards: top.map((x) => x.m.id), sources: top.map((x) => cite(x.m)), exact: true, ctx: { ...keep, focusId: top[0].m.id }, follow: [["Quiz me", "quiz me"], ["Remind me tomorrow", "remind me tomorrow"]] };
      }
      if (material.length) {
        const top = material.slice(0, 3);
        return { text: R(hi, `You saved ${material.length} item${material.length > 1 ? "s" : ""} on ${label} (${top.map((x) => `“${x.m.title}”`).join(", ")}), but no practice question yet. Save one from LeetCode and I’ll link it.`, `${label} par ${material.length} item save hai (${top.map((x) => `“${x.m.title}”`).join(", ")}), lekin abhi koi practice question nahi. LeetCode se ek save karo, main link kar dungi.`), cards: top.map((x) => x.m.id), sources: top.map((x) => cite(x.m)), exact: true, ctx: keep };
      }
      return { text: R(hi, `Nothing saved on ${label} yet — no concept notes and no questions. ${pg && !said.length ? "Want me to save this page?" : ""}`.trim(), `${label} par abhi kuch save nahi hai. ${pg && !said.length ? "Yeh page save kar dun?" : ""}`.trim()), ctx: keep, follow: pg && !said.length ? [["Save this page", "save this page"]] : undefined };
    }
    if (pg && /\b(this|concept|iske|isse)\b/i.test(l)) return { text: R(hi, `I couldn’t tell which DSA concept this page is about. Select the key lines and ask again, or name it — e.g. “any question on binary search?”.`, `Is page ka DSA concept samajh nahi aaya. Key lines select karke dobara poochho, ya naam bolo — jaise “binary search ka koi question?”.`), ctx: keep, listenAfter: true };
  }

  /* “did I save anything for this?” — search with the current page as the query */
  if (/\b(this|these|relevant|related|iske|isse|is question|current)\b/i.test(l.replace(/\bthis (week(end)?|month|year|morning|afternoon|evening|night|mon|tue|wed|thu|fri|sat|sun)[a-z]*/g, "")) && /\b(save|saved|saving|kuch|koi|any|anything|did i|have i|do i have)\b/i.test(l) && !/\b(deadline|remind)\b/i.test(l)) {
    const pg = w.page;
    if (!pg) return { text: R(hi, "I can’t see what you’re looking at here. Use the Acorn extension on the page, or tell me the topic.", "Yahan mujhe page nahi dikh raha. Extension use karein ya topic batayein."), ctx: keep, listenAfter: true };
    const q2 = `${pg.title} ${(pg.selection || "").slice(0, 300)} ${(pg.text || "").slice(0, 400)}`;
    const found = search(q2, w.memories.filter((m) => m.url !== pg.url), now).slice(0, 4);
    if (!found.length) return { text: R(hi, `I don’t have anything saved that relates to “${pg.title}”. Want me to save this page?`, `“${pg.title}” se related kuch saved nahi hai. Yeh page save kar dun?`), ctx: keep, follow: [["Save this page", "save this page"]] };
    return { text: R(hi, `Yes — ${found.length} saved item${found.length > 1 ? "s" : ""} relate to this: “${found[0].title}” (${found[0].source}), saved ${agoTxt(daysAgo(found[0].savedAt, now))}. ${found[0].points[0] ?? ""}`, `Haan — ${found.length} saved items is se related hain: “${found[0].title}” (${found[0].source}). ${found[0].points[0] ?? ""}`), cards: idsOf(found), sources: found.map(cite), ctx: { ...keep, focusId: found[0].id }, follow: [["Summarise", "summarise"], ["Quiz me", "quiz me"]] };
  }

  /* “anything I need to remember today?” */
  if (/(remember|today|aaj|due|pending|need)/i.test(l) && /(anything|something|kuch|what|kya|did i save|need to|zaroori)/i.test(l) && /(today|aaj|tomorrow|kal)/i.test(l) && !/remind me/i.test(l)) {
    const day = /tomorrow|kal/i.test(l) ? 1 : 0; const t0 = startOfDay(now) + day * DAY, t1 = t0 + DAY;
    const rs = w.reminders.filter((r) => !r.done && r.due >= (day ? t0 : 0) && r.due < t1).sort((a, b) => a.due - b.due);
    const dls = w.memories.filter((m) => m.deadline && daysUntil(m.deadline, now) === day);
    const name = day ? R(hi, "tomorrow", "kal") : R(hi, "today", "aaj");
    if (!rs.length && !dls.length) return { text: R(hi, `Nothing saved is due ${name}. You’re clear.`, `${name} ke liye kuch pending nahi hai.`), ctx: keep };
    const lines = [...dls.map((m) => `Deadline ${name}: ${m.title}`), ...rs.filter((r) => !dls.some((m) => m.id === r.memoryId)).map((r) => `${r.title} (${fmtDT(r.due)})`)];
    return { text: R(hi, `For ${name}: ${lines.join("; ")}.`, `${name} ke liye: ${lines.join("; ")}.`), cards: idsOf(dls), sources: dls.map(cite), ctx: { ...keep, focusId: dls[0]?.id } };
  }

  /* save a note / link by voice */
  const save = q.match(/^(?:please\s+)?(?:save|note|remember|add)\s+(?:this\s+)?(?:a\s+)?(?:note|link)?\s*(?:that|:|-)?\s*(.{6,})$/i) || q.match(/^(.{6,}?)\s+(?:save kar(?:o| lo)|note kar(?:o| lo)|yaad rakhna)$/i);
  if (save && !/\b(find|search|dikhao|show)\b/i.test(l)) {
    const body = save[1].trim(); const url = body.match(/https?:\/\/\S+/)?.[0];
    const m = buildMemory({ content: body, url });
    return { text: R(hi, `Saved to your memory: “${m.title}”${m.deadline ? ` — I noticed a date, ${fmtLong(m.deadline)}` : ""}. You can ask me for it anytime.`, `Memory mein save kar liya: “${m.title}”${m.deadline ? ` — date mili: ${fmtLong(m.deadline)}` : ""}. Kabhi bhi puch sakte hain.`), ctx: { ...keep, focusId: m.id }, cards: [m.id], sources: [cite(m)], effects: [{ type: "addMemory", memory: m }] };
  }

  /* quiz */
  if (/quiz|test me|sawal|practice|revise karao/i.test(l)) {
    const t = detectTopics(q).find((x) => w.memories.some((m) => m.topics.includes(x))) ?? focus?.topics[0] ?? ctx.topic;
    if (!t) return { text: R(hi, "Which topic should I quiz you on? For example JavaScript, React or SQL.", "Kis topic par quiz chahiye? Jaise JavaScript, React ya SQL."), ctx: keep, listenAfter: true };
    return { text: R(hi, `Starting a ${TOPICS[t].label} quiz from what you saved.`, `${TOPICS[t].label} ka quiz shuru — aapke saved material se.`), ctx: { ...keep, topic: t }, effects: [{ type: "navigate", href: `/learn?topic=${t}&start=1` }] };
  }

  /* reminders */
  if (/remind|yaad dila|set a reminder/i.test(l)) {
    let title = (q.match(/remind(?: me)?(?: to| about)?\s+(.+?)(?:\s+(?:tomorrow|today|at|on|in)\b.*)?$/i)?.[1] ?? q.match(/(.+?)\s+(?:ke liye )?yaad/i)?.[1])?.replace(/\b(tomorrow|today|kal|aaj)\b/gi, "").trim();
    if (title && /^(me|us)$/i.test(title)) title = undefined;
    const f = focus?.deadline ? focus : undefined;
    if (!title && f) title = "Apply: " + f.title;
    if (!title) { const tp = detectTopics(q)[0]; if (tp) title = "Revise " + TOPICS[tp].label; }
    if (!title) return { text: R(hi, "What should I remind you about?", "Kis cheez ka reminder laga dun?"), ctx: { ...keep, pending: { type: "askTitle" } }, listenAfter: true };
    let t = parseWhen(q, now);
    if (!t && f?.deadline) t = { due: startOfDay(+new Date(f.deadline)) - DAY + 9 * 36e5, label: "a day before the deadline" };
    if (!t) return { text: R(hi, `Sure — “${title}”. When should I remind you?`, `Theek hai — “${title}”. Kab yaad dilaun?`), ctx: { ...keep, pending: { type: "askWhen", title, memoryId: f?.id } }, listenAfter: true };
    return confirmReminder(title, t.due, keep, hi, f?.id);
  }
  if (/\breminders?\b/i.test(l) && !detectTopics(q).length) {
    const up = w.reminders.filter((r) => !r.done).sort((a, b) => a.due - b.due).slice(0, 3);
    return { text: up.length ? R(hi, "Your next reminders: " + up.map((r) => `${r.title} — ${fmtDT(r.due)}`).join("; ") + ".", "Agle reminders: " + up.map((r) => `${r.title} — ${fmtDT(r.due)}`).join("; ") + ".") : R(hi, "You have no pending reminders.", "Koi pending reminder nahi hai."), ctx: keep, effects: [{ type: "navigate", href: "/reminders" }] };
  }

  const topics = detectTopics(q); const srcAsked = Object.keys(SOURCES).some((k) => SOURCES[k].test(q));

  /* follow-ups about the focused memory (context-aware, no need to repeat) */
  if (focus && !topics.length && !srcAsked) {
    if (/requirement|eligib|kya chahiye/i.test(l)) return focus.requirements ? { text: R(hi, `Requirements for ${focus.title}: ${focus.requirements.join("; ")}.`, `${focus.title} ke liye requirements: ${focus.requirements.join("; ")}.`), ctx: { ...keep, focusId: focus.id }, sources: [cite(focus)], follow: [["Make a checklist", "checklist"], ["Remind me", "remind me"]] } : { text: R(hi, "That saved item doesn’t list requirements.", "Is saved item mein requirements nahi hain."), ctx: { ...keep, focusId: focus.id } };
    if (/summar|saar|short mein|explain|samjhao/i.test(l)) return explain(focus, hi, keep);
    if (/checklist|plan|steps/i.test(l)) { const c = checklistFor(focus, now); return { text: R(hi, "Here’s your checklist:\n• " + c.join("\n• "), "Yeh raha checklist:\n• " + c.join("\n• ")), say: "Here is your checklist. " + c.join(". "), ctx: { ...keep, focusId: focus.id }, sources: [cite(focus)], follow: [["Set reminder", "remind me"], ["Quiz me", "quiz me"]] }; }
    if (/deadline|last date|kab tak/i.test(l)) return { text: focus.deadline ? R(hi, `The deadline for ${focus.title} is ${fmtLong(focus.deadline)} (${inTxt(daysUntil(focus.deadline, now))}).`, `${focus.title} ki deadline ${fmtLong(focus.deadline)} hai (${inTxt(daysUntil(focus.deadline, now))}).`) : R(hi, "I don’t have a deadline saved for that.", "Iska deadline saved nahi hai."), ctx: { ...keep, focusId: focus.id }, sources: [cite(focus)] };
  }
  /* explain a specific saved article/topic */
  if (/explain|samjhao|summar|saar/i.test(l)) {
    const r = search(q, w.memories, now)[0] ?? focus;
    if (r) return explain(r, hi, keep);
  }

  /* deadlines / opportunities */
  if (/deadline|last date|apply by|due|kab tak|baaki/i.test(l) || (topics.includes("internship") && /upcoming|soon|which/i.test(l))) {
    let list = w.memories.filter((m) => m.deadline && daysUntil(m.deadline, now) >= 0);
    if (topics.length) { const f2 = list.filter((m) => m.topics.some((t) => topics.includes(t))); if (f2.length) list = f2; }
    list.sort((a, b) => +new Date(a.deadline!) - +new Date(b.deadline!));
    if (!list.length) return { text: R(hi, "None of your saved items has an upcoming deadline.", "Aapke saved items mein koi upcoming deadline nahi hai."), ctx: keep };
    const top = list[0]; const d = daysUntil(top.deadline!, now);
    const names = list.slice(0, 3).map((m) => `${m.title.split(" — ")[0]} (${fmt(m.deadline!)})`).join(", ");
    return { text: R(hi, `${list.length} saved ${list.length > 1 ? "items have" : "item has"} a deadline. Closest first: ${names}. “${top.title}” closes ${inTxt(d)}. Want a reminder?`, `${list.length} saved items mein deadline hai: ${names}. “${top.title}” ${inTxt(d)} band ho rahi hai. Reminder laga dun?`), say: `${list.length} saved items have a deadline. The closest is ${top.title}, ${inTxt(d)}. Want a reminder?`, cards: idsOf(list.slice(0, 4)), sources: list.slice(0, 4).map(cite), ctx: { ...keep, focusId: top.id }, follow: [["Set reminder", "remind me"], ["Requirements", "requirements"]] };
  }

  const res = search(q, w.memories, now);
  if (!res.length)
    return { text: R(hi, "I couldn’t find anything saved for that, and I won’t guess. Which topic or app did you save it in — for example internships, React, SQL or LinkedIn?", "Is baare mein kuch saved nahi mila, aur main andaza nahi lagaungi. Kaunsa topic ya app tha — jaise internships, React, SQL, LinkedIn?"), say: R(hi, "I couldn’t find that. Which topic or app did you save it in?", "Mujhe woh nahi mila. Kaunsa topic ya app tha?"), ctx: keep, listenAfter: true };
  const top = res[0]; const n = res.length; const tl = topics.length ? TOPICS[topics[0]].label : "that";

  /* prep / interview intent */
  if (topics.length && /interview|exam|revise|revision|prepare|preparation|study|padhna|karna hai/i.test(l)) {
    const t = parseWhen(q, now);
    const next: Ctx = { ...keep, focusId: top.id, topic: topics[0], pending: { type: "confirmReminder", title: `Revise ${tl}`, due: t?.due ?? startOfDay(now) + DAY + 9 * 36e5 } };
    return { text: R(hi, `Sure! I found ${n} ${tl} resource${n > 1 ? "s" : ""} you saved. Would you like a quick explanation or a quiz? I can also set a reminder to revise ${t?.label ?? "tomorrow"} morning — say yes to confirm.`, `Bilkul! Maine ${n} ${tl} resources dhoondhe jo aapne save kiye the. Quick explanation chahiye ya quiz? ${t ? (t.label === "tomorrow" ? "kal" : t.label) : "kal"} subah revise karne ka reminder bhi laga sakti hoon — haan bolein.`), say: R(hi, `Sure! I found ${n} ${tl} resources you saved. Would you like a quick explanation or a quiz?`, `Bilkul! Maine ${n} ${tl} resources dhoondhe. Quick explanation chahiye ya quiz?`), cards: idsOf(res.slice(0, 5)), sources: res.slice(0, 5).map(cite), ctx: next, follow: [["Yes, remind me", "yes"], ["Quick explanation", "explain " + tl], ["Quiz me", "quiz me on " + tl], ["No thanks", "no"]] };
  }

  const dl = top.deadline && daysUntil(top.deadline, now) >= 0 ? ` The application deadline is ${fmtLong(top.deadline)}.` : "";
  const text = n <= 2 && topics.includes("internship")
    ? R(hi, `I found ${n === 1 ? "one internship" : "two internship opportunities"}${n === 2 ? ". One is" : ":"} “${top.title}”, saved ${agoTxt(daysAgo(top.savedAt, now))} from ${top.source}.${dl} Would you like to see its requirements and deadline?`, `${n} internship mili. “${top.title}” (${top.source}).${dl ? ` Deadline ${fmtLong(top.deadline!)} hai.` : ""} Requirements dekhna chahenge?`)
    : R(hi, `I found ${n} saved item${n > 1 ? "s" : ""} about ${tl}. Top match: “${top.title}” from ${top.source}, saved ${agoTxt(daysAgo(top.savedAt, now))}.${dl} Want a summary, a checklist or a quiz?`, `${tl} ke baare mein ${n} saved items mile. Sabse achha match: “${top.title}” (${top.source}).${dl ? ` Deadline ${fmtLong(top.deadline!)}.` : ""} Summary, checklist ya quiz?`);
  return { text, say: text.replace(/[“”]/g, ""), cards: idsOf(res.slice(0, 4)), sources: res.slice(0, 4).map(cite), ctx: { ...keep, focusId: top.id, topic: topics[0] ?? ctx.topic }, follow: [["Summarise", "summarise"], ["Checklist", "checklist"], ...(top.requirements ? [["Requirements", "requirements"] as [string, string]] : []), ...(top.deadline ? [["Remind me", "remind me"] as [string, string]] : []), ["Quiz me", "quiz me"]] };
}

function confirmReminder(title: string, due: number, keep: Ctx, hi: boolean, memoryId?: string): Reply {
  return { text: R(hi, `Shall I set a reminder “${title}” for ${fmtDT(due)}? Say yes to confirm.`, `“${title}” ka reminder ${fmtDT(due)} ke liye laga dun? Haan bolein.`), ctx: { ...keep, pending: { type: "confirmReminder", title, due, memoryId } }, listenAfter: true, follow: [["Yes", "yes"], ["No", "no"]] };
}
function explain(m: Memory, hi: boolean, keep: Ctx): Reply {
  const body = m.points.slice(0, 4).join(". ");
  return { text: R(hi, `From your saved “${m.title}” (${m.source}): ${body}.`, `Aapke saved “${m.title}” (${m.source}) se: ${body}.`), ctx: { ...keep, focusId: m.id }, cards: [m.id], sources: [cite(m)], follow: [["Checklist", "checklist"], ["Quiz me", "quiz me"]] };
}
