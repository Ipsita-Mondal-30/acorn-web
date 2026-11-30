import fs from "fs";
import path from "path";
import { Memory, Reminder, Settings } from "../types";
import { remindersForMemory } from "../extract";

export interface Followup { id: string; topic: string; at: number; subject: string; body: string; status: "draft" | "scheduled" }
export interface Meta { lastDigest?: string; tgChat?: number; tgCode?: string; tgOffset?: number; followups?: Followup[] }
export interface DB { memories: Memory[]; reminders: Reminder[]; settings: Settings; meta?: Meta }
export const dataDir = () => DIR;
export const meta = (): Meta => (db().meta ??= {});
const DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "acorn.json");
const DEFAULT: Settings = { lang: "en-IN", speak: true, rate: 1, autoListen: false };
const g = globalThis as unknown as { __acornDb?: DB };

export function db(): DB {
  if (g.__acornDb) return g.__acornDb;
  try { g.__acornDb = JSON.parse(fs.readFileSync(FILE, "utf8")); g.__acornDb!.settings = { ...DEFAULT, ...g.__acornDb!.settings }; }
  catch { g.__acornDb = { memories: [], reminders: [], settings: DEFAULT }; }
  return g.__acornDb!;
}
export function persist() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(db())); fs.renameSync(FILE + ".tmp", FILE);
}
const rid = () => "r-" + Date.now() + Math.random().toString(36).slice(2, 6);

export function addMemory(m: Memory): { memory: Memory; reminders: Reminder[] } {
  const d = db(); d.memories.unshift(m);
  const rs = remindersForMemory(m).map((r) => ({ ...r, id: rid(), done: false }));
  d.reminders.push(...rs); persist(); return { memory: m, reminders: rs };
}
export function addReminder(r: Omit<Reminder, "id" | "done">): Reminder {
  const x = { ...r, id: rid(), done: false }; db().reminders.push(x); persist(); return x;
}
export const health = () => ({ whisper: !!process.env.WHISPER_URL, llm: !!process.env.ANTHROPIC_API_KEY, telegram: !!process.env.TELEGRAM_BOT_TOKEN, auth: !!process.env.ACORN_TOKEN });
