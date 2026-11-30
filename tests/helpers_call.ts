// Pure (keyless) parts of the call agent: note picking, time slots, hang-up draft, scheduling.
import fs from "fs"; import os from "os"; import path from "path";
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "acorn-call-")); delete process.env.ANTHROPIC_API_KEY;
export function call(): [string, boolean, string][] {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { db, addMemory } = require("../lib/server/db"); const c = require("../lib/server/call"); const out: [string, boolean, string][] = [];
  const mem = (id: string, title: string, content: string, kind?: string) => ({ id, title, description: content, content, source: "Note", type: "note", savedAt: new Date().toISOString(), tags: [], topics: [], companies: [], deadline: null, points: [], status: "saved", kind });
  out.push(["no notes → no one to pick", c.pickNotes().length === 0, ""]);
  addMemory(mem("1", "BFS level-by-level traversal", "BFS uses a queue", "concept")); addMemory(mem("2", "DFS depth-first traversal", "DFS uses a stack", "concept")); addMemory(mem("3", "Google internship", "apply soon", "job"));
  out.push(["topic 'BFS and DFS' picks both graph notes, not the job", c.pickNotes("BFS and DFS").map((m: { id: string }) => m.id).sort().join() === "1,2", JSON.stringify(c.pickNotes("BFS and DFS").map((m: { id: string }) => m.id))]);
  out.push(["unknown topic picks nothing", c.pickNotes("quantum physics").length === 0, ""]);
  out.push(["no topic prefers concepts/questions", c.pickNotes().every((m: { kind: string }) => m.kind === "concept"), ""]);
  const noon = new Date(2026, 10, 30, 12, 0).getTime(); const s = c.slots(noon);
  out.push(["slots offer tonight 9pm before 9pm", s[0].label === "Tonight at 9 pm" && s.length === 3, JSON.stringify(s.map((x: { label: string }) => x.label))]);
  const late = c.slots(new Date(2026, 10, 30, 22, 0).getTime()); out.push(["after 9pm no 'tonight' slot", !late.some((x: { label: string }) => /Tonight/.test(x.label)), ""]);
  const h = c.hangup("BFS", 1, 3); out.push(["hang-up email asks to schedule a call later and names progress", /schedule a call for later/.test(h.draft.subject) && /1 of 3/.test(h.draft.body), h.draft.subject]);
  const before = db().reminders.length; const ok = c.schedule("BFS", Date.now() + 36e5); out.push(["scheduling creates a real reminder", ok.ok && db().reminders.length === before + 1, ""]);
  out.push(["scheduling in the past is rejected", c.schedule("BFS", 1000).ok === false, ""]);
  return out;
}
