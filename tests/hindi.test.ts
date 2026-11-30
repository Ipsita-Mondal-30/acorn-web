// Hindi speech recognition returns Devanagari; these must behave like their Hinglish equivalents.
import { respond, romanise } from "../lib/engine";
import type { Memory } from "../lib/types";
import { call } from "./helpers_call";

const now = Date.UTC(2026, 10, 30, 6, 0); // 30 Nov 2026, 11:30 IST
const mk = (id: string, title: string, deadline: string | null, content: string): Memory => ({ id, title, description: content, content, source: "Screenshot", type: "image", savedAt: new Date(now - 864e5).toISOString(), tags: ["internships"], topics: ["internship"], companies: ["Google"], deadline, points: [], status: "saved", kind: "job" });
const mems = [mk("a", "Google STEP Internship 2027", new Date(Date.UTC(2026, 11, 1, 18, 29)).toISOString(), "Google STEP internship, apply by 1 December 2026")];
const ask = (t: string) => respond(t, {}, { memories: mems, reminders: [], now }).text;
let pass = 0, fail = 0; const check = (n: string, ok: boolean, got = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${ok ? "" : "\n      got: " + got}`); };

check("romanise leaves English alone", romanise("did I save anything?") === "did I save anything?");
const a1 = ask("कल क्या डेडलाइन है?"); check("Devanagari 'kal kya deadline hai' finds tomorrow's deadline", /Google STEP/.test(a1) && !/nahi mila/.test(a1), a1);
const a2 = ask("मैंने कोई इंटर्नशिप सेव की है?"); check("Devanagari 'did I save an internship'", /Google STEP/.test(a2), a2);
const a3 = ask("आज क्या याद दिलाना है"); check("'what should I be reminded of today' does NOT create a junk reminder", !/laga dun|Haan bolein/.test(a3), a3);
const a4 = ask("kal kya deadline hai?"); check("Roman Hinglish still works", /Google STEP/.test(a4), a4);
const a5 = ask("कुछ नहीं बस ऐसे ही"); check("unrelated Hindi does not invent an answer", !/Google STEP/.test(a5), a5);

console.log("-- call agent (no network)");
const r = call(); r.forEach(([n, ok, got]) => check(n, ok, got));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
