// Drives the REAL Acorn app in headless Chrome and records it. Pass 1 forwards API calls and caches the real responses;
// pass 2 replays them with exact audio timings so video and voice line up. Usage: node record.mjs <1|2> <A|B>
import puppeteer from "/tmp/hf/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js";
import fs from "fs";

const PASS = Number(process.argv[2] || 1), CLIP = process.argv[3] || "A", BASE = "http://localhost:3199";
const CACHE = "/tmp/film/cache.json", DUR = "/tmp/film/durations.json";
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
const dur = fs.existsSync(DUR) ? JSON.parse(fs.readFileSync(DUR, "utf8")) : {};
const API = ["/api/ask", "/api/call", "/api/ingest"];
const ANSWERS = {
  A: [{ text: "Did I save any internship?", voice: "user" }, { text: "कल क्या डेडलाइन है?", voice: "hindi" }],
  B: [{ text: "It goes as deep as possible along a branch, using a stack or recursion.", voice: "user" }, { text: "A stack, I think?", voice: "user" }],
};

const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--no-sandbox", "--hide-scrollbars"], defaultViewport: null });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

await page.evaluateOnNewDocument((answers, durData) => {
  const words = (t) => t.trim().split(/\s+/).length;
  const ttsDur = (t) => durData["tts:" + t] ?? 450 + 330 * words(t);
  const userDur = (t) => durData["stt:" + t] ?? 500 + 300 * words(t);
  window.__events = []; window.__active = 0; window.__answers = answers; const ev = (o) => window.__events.push({ ...o, at: Date.now() });
  let timers = [], cur = null;
  const stub = {
    getVoices: () => [],
    cancel() { timers.forEach(clearTimeout); timers = []; if (cur) { const u = cur; cur = null; window.__active--; ev({ kind: "tts-cancel", text: u.text }); u.onerror && u.onerror({ error: "canceled" }); } },
    speak(u) { cur = u; window.__active++; ev({ kind: "tts", text: u.text, lang: u.lang }); timers.push(setTimeout(() => { if (cur === u) { cur = null; window.__active--; ev({ kind: "tts-end", text: u.text }); u.onend && u.onend({}); } }, ttsDur(u.text))); },
  };
  Object.defineProperty(window, "speechSynthesis", { value: stub, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = ""; this.rate = 1; this.voice = null; } };
  window.webkitSpeechRecognition = window.SpeechRecognition = class {
    start() {
      const a = window.__answers.shift();
      if (!a) { this.onerror && this.onerror({ error: "no-speech" }); this.onend && this.onend(); return; }
      this.onstart && this.onstart();
      const ws = a.text.split(/\s+/), total = userDur(a.text), pre = 700; ev({ kind: "stt", text: a.text, voice: a.voice, ms: total, startsAt: Date.now() + pre });
      ws.forEach((w, i) => setTimeout(() => { const part = ws.slice(0, i + 1).join(" "); this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: part, confidence: 0.92 }], { isFinal: false })] }); }, pre + (total * (i + 1)) / (ws.length + 0.5)));
      setTimeout(() => { this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: a.text, confidence: 0.93 }], { isFinal: true })] }); this.onend && this.onend(); }, pre + total + 250);
    }
    stop() {} abort() {}
  };
  document.addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div"); c.id = "__cur";
    c.style.cssText = "position:fixed;left:-60px;top:-60px;width:28px;height:28px;border-radius:50%;background:#ffd85a;border:3px solid #111;z-index:99999;pointer-events:none;transition:left .6s cubic-bezier(.4,0,.2,1),top .6s cubic-bezier(.4,0,.2,1);box-shadow:3px 3px 0 #111";
    document.documentElement.style.zoom = "1.32"; c.style.zoom = String(1/1.32); document.body.appendChild(c); window.__cur = (x, y) => { c.style.left = x - 14 + "px"; c.style.top = y - 14 + "px"; };
  });
}, JSON.parse(JSON.stringify(ANSWERS[CLIP])), dur);

await page.setRequestInterception(true);
const started = new Map();
const keyOf = (req) => { const u = new URL(req.url()); return u.pathname + "|" + ((req.headers()["content-type"] || "").includes("multipart") ? "file" : req.postData()); };
page.on("request", async (req) => {
  const u = new URL(req.url()); if (!(req.method() === "POST" && API.includes(u.pathname))) return req.continue();
  const key = keyOf(req);
  if (PASS === 2 && cache[key]) { await new Promise((r) => setTimeout(r, Math.max(1100, Math.min(cache[key].ms, 4500)))); return req.respond({ status: cache[key].status, contentType: "application/json", body: cache[key].body }); }
  started.set(key, Date.now()); req.continue();
});
page.on("response", async (res) => {
  const req = res.request(); const u = new URL(req.url());
  if (PASS !== 1 || !(req.method() === "POST" && API.includes(u.pathname))) return;
  const key = keyOf(req);
  try { cache[key] = { status: res.status(), body: await res.text(), ms: Date.now() - (started.get(key) || Date.now()) }; fs.writeFileSync(CACHE, JSON.stringify(cache)); } catch {}
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (t) => `::-p-text(${t})`;
async function moveTo(x, y) { await page.evaluate((a, b) => window.__cur && window.__cur(a, b), x, y); await sleep(750); }
async function click(sel) { const el = await page.waitForSelector(sel, { visible: true, timeout: 60000 }); await el.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "smooth" })); await sleep(900); const b = await el.boundingBox(); await moveTo(b.x + b.width / 2, b.y + b.height / 2); await el.click(); await sleep(250); }
async function typeIn(sel, t) { const el = await page.waitForSelector(sel, { visible: true }); const b = await el.boundingBox(); await moveTo(b.x + 60, b.y + b.height / 2); await el.click(); await page.keyboard.type(t, { delay: 75 }); }
const idle = async (ms = 800) => { await page.waitForFunction(() => window.__active === 0, { timeout: 90000 }); await sleep(ms); };

for (const p of ["/", "/inbox", "/call", "/library"]) await page.goto(BASE + p, { waitUntil: "networkidle2" }).catch(() => {});
const recStart = Date.now();
const rec = await page.screencast({ path: `/tmp/film/clip${CLIP}.mp4` });
const marks = []; const mark = (n) => marks.push({ n, t: Date.now() - recStart });

if (CLIP === "A") { try {
  await page.goto(BASE + "/inbox", { waitUntil: "networkidle2" }); mark("inbox"); await sleep(1800);
  await moveTo(720, 340); const input = await page.$("input[type=file]"); mark("upload");
  await input.uploadFile("/tmp/film/post.png"); await page.waitForSelector(text("saved"), { timeout: 90000 }); mark("read"); await sleep(4500);
  await page.goto(BASE + "/", { waitUntil: "networkidle2" }); await sleep(1500); mark("home");
  await click('button[aria-label="Tap the mic and speak"]'); mark("tap1");
  await page.waitForFunction(() => window.__events.some((e) => e.kind === "stt"), { timeout: 60000 });
  await page.waitForFunction(() => window.__events.filter((e) => e.kind === "tts-end").length >= 2, { timeout: 90000 }); await idle(2200); mark("answer1");
  await click('button[aria-label="Tap the mic and speak"]'); mark("tap2");
  await page.waitForFunction(() => window.__events.filter((e) => e.kind === "stt").length >= 2, { timeout: 60000 });
  await page.waitForFunction(() => window.__events.filter((e) => e.kind === "tts-end").length >= 3, { timeout: 90000 }); await idle(3000); mark("answer2");
} catch (e) { console.log("FAILED at", marks.at(-1), e.message.slice(0, 160)); console.log((await page.evaluate(() => document.body.innerText)).slice(0, 500)); await page.screenshot({ path: "/tmp/film/failA.png" }); await rec.stop(); await browser.close(); process.exit(1); } }
if (CLIP === "B") { try {
  await page.goto(BASE + "/call", { waitUntil: "networkidle2" }); mark("call"); await sleep(1500);
  await typeIn('input[aria-label="Quiz topic"]', "BFS and DFS"); await sleep(500);
  await click("button::-p-text(Call me now)"); mark("dial"); await page.waitForSelector(text("Acorn is calling"), { timeout: 90000 }); mark("ring"); await sleep(1900);
  await click("button::-p-text(Pick up)"); mark("pickup");
  await page.waitForFunction(() => window.__events.some((e) => e.kind === "tts" && /^Question 3/.test(e.text)), { timeout: 150000 }); mark("q3");
  await sleep(2000); await click("button::-p-text(Hang up)"); mark("hangup");
  await page.waitForSelector(text("Follow-up email"), { timeout: 30000 }); mark("email"); await sleep(4200);
  await click("button::-p-text(Tomorrow at 8 am)"); await page.waitForSelector(text("Scheduled"), { timeout: 30000 }); mark("scheduled"); await sleep(4200);
} catch (e) { console.log("FAILED at", marks.at(-1), e.message.slice(0, 120)); console.log((await page.evaluate(() => document.body.innerText)).slice(0, 600)); await page.screenshot({ path: "/tmp/film/fail.png" }); await rec.stop(); await browser.close(); process.exit(1); } }
await rec.stop(); const events = await page.evaluate(() => window.__events);
fs.writeFileSync(`/tmp/film/events${CLIP}.json`, JSON.stringify({ recStart, marks, events }, null, 1));
await browser.close(); console.log("done", CLIP, "events", events.length, "marks", marks.length);
