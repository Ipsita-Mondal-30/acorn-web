// End-to-end tests of the capture + reminder platform against a local fake of the Telegram Bot API
// (the real Telegram servers can't be reached from CI). Run: npm run test:platform
import http from "http"; import fs from "fs"; import os from "os"; import path from "path";

const sent: { chat: number; text: string }[] = []; const queue: unknown[] = []; let uid = 0;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const srv = http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    const j = (r: unknown) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ ok: true, result: r })); };
    const m = req.url!.split("/").pop()!; const b = body ? JSON.parse(body) : {};
    if (req.url!.includes("/file/")) { res.setHeader("content-type", "image/png"); return void res.end(PNG); }
    if (m === "getMe") return j({ username: "acorn_test_bot" });
    if (m === "getFile") return j({ file_path: "photos/p.png" });
    if (m === "sendMessage") { sent.push({ chat: b.chat_id, text: b.text }); return j({}); }
    if (m === "getUpdates") { const u = queue.splice(0); return void (u.length ? j(u) : setTimeout(() => j([]), 150)); }
    res.statusCode = 404; res.end("{}");
  });
});

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, got?: unknown) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${n}${ok ? "" : "\n      got: " + JSON.stringify(got)}`); };
const last = () => sent[sent.length - 1]?.text ?? "";

(async () => {
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  Object.assign(process.env, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "acorn-")), TELEGRAM_BOT_TOKEN: "test", TELEGRAM_API_BASE: `http://127.0.0.1:${(srv.address() as { port: number }).port}`, TZ: "Asia/Kolkata", DIGEST_HOUR: "9" });
  delete process.env.ANTHROPIC_API_KEY;
  const { db, meta } = await import("../lib/server/db"); const tg = await import("../lib/server/telegram"); const sch = await import("../lib/server/scheduler");
  const { ingestFile, ingestText, safeUrl } = await import("../lib/server/ingest"); const { readFile } = await import("../lib/server/files");
  const code = tg.pairing().code;
  const msg = (chat: number, o: object) => tg.handleMessage({ chat: { id: chat }, ...o });

  console.log("-- pairing & security");
  await msg(1, { text: "/start WRONG" }); check("wrong pairing code is refused", !tg.tgPaired() && /pairing code/.test(last()), last());
  await msg(1, { text: "hello there my name is x" }); check("unpaired chat can't save anything", db().memories.length === 0 && /isn't paired/.test(last()), last());
  await msg(1, { text: "/start " + code }); check("correct code pairs the chat", tg.tgPaired() && /Connected/.test(last()), last());
  const n0 = db().memories.length; await msg(2, { text: "/start " + code }); await msg(2, { text: "Software intern hiring, last date 5 Dec 2026, apply fast now" });
  check("a stranger chat is ignored after pairing", db().memories.length === n0 && sent.every((s) => s.chat !== 2), sent.filter((s) => s.chat === 2));

  console.log("-- capture over Telegram");
  await msg(1, { text: "Google STEP internship 2027 - applications open. Last date to apply: 2 days left. Eligibility: 1st/2nd year students." });
  let m = db().memories[0];
  check("forwarded post saved with deadline + reminders", m?.via === "telegram" && !!m.deadline && db().reminders.some((r) => r.memoryId === m.id), m);
  check("reply confirms saving and deadline", /Saved/.test(last()) && /Deadline/.test(last()), last());
  await msg(1, { photo: [{ file_id: "a", file_size: 10 }, { file_id: "b", file_size: 20 }] });
  m = db().memories[0]; check("photo is downloaded and stored as a file", m.type === "image" && !!m.fileId && !!readFile(m.fileId!), m);
  check("without a Claude key it says it couldn't read the image (no hallucinated text)", /can't read it without ANTHROPIC_API_KEY/.test(last()) && !/deadline/i.test(m.content), last());
  const cnt = db().memories.length; await msg(1, { photo: [{ file_id: "a" }] });
  check("same screenshot twice → duplicate, not saved again", db().memories.length === cnt && /Already saved/.test(last()), last());
  await msg(1, { document: { file_id: "d", mime_type: "application/zip" } }); check("unsupported document is rejected politely", /screenshots\/photos and PDFs/.test(last()), last());
  await msg(1, { document: { file_id: "d", mime_type: "image/png", file_size: 9e6 } }); check("oversize file is rejected", /over 5 MB/.test(last()), last());
  await msg(1, { text: "what is due this week?" }); check("questions go to the assistant, not saved as notes", db().memories.length === cnt && last().length > 5, last());
  await msg(1, { text: "/today" }); check("/today returns the digest", /Deadlines closing in|Reminders for today|Nothing due/.test(last()), last());

  console.log("-- ingest edge cases");
  check("localhost / private links are blocked (SSRF)", !safeUrl("http://localhost:3000/x") && !safeUrl("http://192.168.1.5/a") && !safeUrl("http://169.254.169.254/latest") && !safeUrl("file:///etc/passwd") && !!safeUrl("https://example.com/p"), 0);
  check("unsupported mime rejected", !(await ingestFile(Buffer.from("x"), "application/zip", "upload")).ok, 0);
  check("empty ingest rejected", !(await ingestText({ text: "" }, "upload")).ok, 0);
  check("file ids can't traverse paths", readFile("../../etc/passwd") === null && readFile("..%2f..") === null, 0);

  console.log("-- file validation & recall");
  const { sniff } = await import("../lib/server/ingest"); const { respond } = await import("../lib/engine");
  check("magic bytes: PNG/JPEG/PDF recognised, text and empty are not", sniff(PNG) === "image/png" && sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0])) === "image/jpeg" && sniff(Buffer.from("%PDF-1.4 x")) === "application/pdf" && sniff(Buffer.from("hello world, not an image")) === null && sniff(Buffer.alloc(0)) === null, 0);
  check("text pretending to be a PNG is rejected", !(await ingestFile(Buffer.from("not an image at all"), "image/png", "upload")).ok, 0);
  check("empty file rejected", !(await ingestFile(Buffer.alloc(0), "image/png", "upload")).ok, 0);
  const cook = { ...db().memories[0], id: "m-cook", title: "Cooking class on Saturday", content: "Weekend cooking class at the community hall", description: "Cooking class", topics: [], tags: [], deadline: null, kind: "event" as const };
  const w = { memories: [cook], reminders: [] }; const ans = (q: string) => respond(q, {}, w).text;
  check("recall: 'did I save anything about cooking?' finds the cooking class (title word + stemming)", /Cooking class/.test(ans("did I save anything about cooking?")), ans("did I save anything about cooking?"));
  check("'this weekend' is a time word, not 'this page'", !/what you.re looking at/.test(ans("any event this weekend?")), ans("any event this weekend?"));
  check("recall: unrelated topic is not guessed", /won.t guess|couldn.t find/i.test(ans("did I save something from Netflix?")), ans("did I save something from Netflix?"));

  console.log("-- scheduler");
  const base = Date.parse("2026-12-01T09:05:00+05:30");
  const mem = { ...db().memories[0] }; 
  db().reminders.push({ id: "r-due", title: "Apply: Google STEP", due: base - 60_000, done: false }, { id: "r-future", title: "later", due: base + 36e5, done: false }, { id: "r-stale", title: "ancient", due: base - 5 * 864e5, done: false });
  sent.length = 0; await sch.tick(base);
  check("due reminder is pushed to the phone", sent.some((s) => /Apply: Google STEP/.test(s.text)), sent);
  check("future reminder is NOT pushed yet", !sent.some((s) => /^🔔 later/.test(s.text)), sent);
  check("stale reminder (server was off for days) is not spammed", !sent.some((s) => /ancient/.test(s.text)), sent);
  check("digest also leaves out stale overdue reminders", !sent.some((s) => /Good morning/.test(s.text) && /ancient/.test(s.text)), sent);
  const before = sent.length; await sch.tick(base + 60_000); check("nothing is pushed twice", sent.filter((s) => /^🔔 Apply: Google STEP/.test(s.text)).length === 1, sent.length - before);
  check("morning digest sent once at 9am", sent.filter((s) => /Good morning/.test(s.text)).length <= 1 && meta().lastDigest === "2026-12-01", meta());
  db().memories.push({ ...mem, id: "m-old", title: "Old DSA roadmap screenshot", savedAt: new Date(base - 12 * 864e5).toISOString(), deadline: null, lastSurfacedAt: undefined, kind: "concept", url: undefined, hash: "x" });
  sent.length = 0; await sch.tick(Date.parse("2026-12-02T09:10:00+05:30"));
  const dg = sent.find((s) => /Good morning/.test(s.text))?.text ?? "";
  check("forgotten saved item is resurfaced in the next digest", /Old DSA roadmap/.test(dg) && /never revisited|haven't looked/.test(dg), dg);
  check("…and marked so it isn't nagged again", !!db().memories.find((x) => x.id === "m-old")?.lastSurfacedAt, 0);
  sent.length = 0; await sch.tick(Date.parse("2026-12-03T09:10:00+05:30")); check("resurfaced item not repeated the next day", !sent.some((s) => /Old DSA roadmap/.test(s.text)), sent);
  const lastD = meta().lastDigest; await sch.tick(Date.parse("2026-12-03T03:00:00+05:30")); check("no digest before 9am", meta().lastDigest === lastD, meta());

  console.log("-- real polling loop");
  sent.length = 0; meta().tgChat = undefined; const code2 = tg.pairing().code;
  queue.push({ update_id: 1001, message: { chat: { id: 7 }, text: "/start " + code2 } });
  await tg.startTelegram(); await new Promise((r) => setTimeout(r, 900));
  check("bot long-poll receives /start and pairs", tg.tgPaired() && meta().tgChat === 7 && meta().tgOffset === 1001, meta());
  console.log(`\n${pass} passed, ${fail} failed`); srv.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
