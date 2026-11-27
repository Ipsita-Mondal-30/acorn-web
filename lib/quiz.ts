import { Memory } from "./types";
import { sentences } from "./extract";

export interface Question { q: string; groups: string[][]; model: string; source: string; memoryId: string }

/** Cloze questions generated from the user's own saved content — the answer is always grounded in a saved item. */
export function buildQuiz(topic: string, mems: Memory[], max = 6): Question[] {
  const out: Question[] = [];
  for (const m of mems.filter((x) => x.topics.includes(topic))) {
    for (const s of sentences(m.content)) {
      const words = s.replace(/[^\p{L}\p{N}\s/'-]/gu, "").split(/\s+/);
      const cand = words.map((w, i) => ({ w, i })).filter((x) => x.w.length >= 5 && !/^(which|their|there|where|should|always|every)$/i.test(x.w));
      if (words.length < 5 || !cand.length) continue;
      const pick = cand.sort((a, b) => b.w.length - a.w.length)[0];
      const blank = words.map((w, i) => (i === pick.i ? "_____" : w)).join(" ");
      out.push({ q: `Fill in the blank (from “${m.title}”): ${blank}`, groups: [[pick.w.toLowerCase()]], model: s, source: `${m.title} (${m.source})`, memoryId: m.id });
    }
  }
  // spread across memories deterministically, then cap
  const byMem = new Map<string, Question[]>(); out.forEach((x) => byMem.set(x.memoryId, [...(byMem.get(x.memoryId) ?? []), x]));
  const lists = [...byMem.values()]; const mixed: Question[] = [];
  for (let i = 0; mixed.length < max && lists.some((l) => l[i]); i++) lists.forEach((l) => l[i] && mixed.length < max && mixed.push(l[i]));
  return mixed;
}
export function grade(q: Question, answer: string): { ok: boolean; partial: boolean } {
  const a = answer.toLowerCase();
  const hit = q.groups.filter((g) => g.some((k) => a.includes(k))).length;
  return { ok: hit === q.groups.length, partial: hit > 0 && hit < q.groups.length };
}
