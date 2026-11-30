// Records the REAL Acorn Chrome extension on a web page: hotkey -> overlay opens and listens -> "save this" -> saved.
// The hotkey is triggered through the same toggle() the OS shortcut calls (headless Chrome cannot press OS-level shortcuts);
// a keycap graphic is shown so viewers see what the user presses. Speech recognition/synthesis are stubbed inside the
// extension's own (isolated) world so timing is exact. Usage: node record_ext.mjs <1|2>
import puppeteer from "/tmp/hf/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js";
import fs from "fs";

const PASS = Number(process.argv[2] || 1);
const EXT = "/Users/ipsitamondal/Library/Application Support/Claude/scratch-workspaces/e1b07570-8856-40ba-ae71-777ad17368d3/b44afa92-d398-4847-a48e-237a1348cfe9/scratch-2026-11-27-befd3d/acorn-web/extension";
const CACHE = "/tmp/film/cache.json", DUR = "/tmp/film/durations.json";
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
const dur = fs.existsSync(DUR) ? JSON.parse(fs.readFileSync(DUR, "utf8")) : {};
const SAY = "Bookmark this article.";

const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, defaultViewport: null, pipe: true,
  enableExtensions: [EXT], args: ["--no-sandbox", "--hide-scrollbars"],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const worker = await (await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().includes("background.js"), { timeout: 20000 })).worker();
await worker.evaluate(() => chrome.storage.sync.set({ server: "http://localhost:3199" }));
for (const p of await browser.pages()) if (!p.url().startsWith("http://localhost:8099")) await p.close().catch(() => {});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

// API cache/replay for the extension's calls (made from the service worker, so intercept at the worker level is not possible);
// the extension calls the real server in both passes. Determinism comes from using the same saved page both times.
await page.goto("http://localhost:8099/bfs", { waitUntil: "networkidle2" });
await page.evaluate(() => { document.documentElement.style.zoom = "1.25"; });
// keycap graphic (main world)
await page.evaluate(() => {
  const k = document.createElement("div"); k.id = "__keys";
  k.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%) scale(.6);opacity:0;z-index:2147483646;display:flex;gap:14px;font:800 34px system-ui;transition:all .25s";
  k.innerHTML = ["⌥ Option", "⇧ Shift", "A"].map((t) => `<span style="background:#fff;color:#111;border:4px solid #111;border-radius:16px;padding:14px 22px;box-shadow:0 8px 0 #111">${t}</span>`).join("<span style='align-self:center;font-size:30px;color:#111'>+</span>");
  document.body.appendChild(k);
  const c = document.createElement("div"); c.id = "__txt"; c.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);opacity:0;z-index:2147483646;background:#111;color:#ffd85a;font:800 26px system-ui;border-radius:99px;padding:10px 26px;transition:opacity .25s";
  c.textContent = "Works on any web page"; document.body.appendChild(c);
});
const tabId = await worker.evaluate(async () => (await chrome.tabs.query({ url: "http://localhost:8099/*" }))[0].id);

// speech stubs inside the extension's isolated world
const stubs = (answer, ms, ttsDur) => {
  window.__ev = []; const ev = (o) => window.__ev.push({ ...o, at: Date.now() });
  let timers = [], cur = null;
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    cancel() { timers.forEach(clearTimeout); timers = []; if (cur) { const u = cur; cur = null; ev({ kind: "tts-cancel", text: u.text }); u.onerror && u.onerror({}); } },
    speak(u) { cur = u; ev({ kind: "tts", text: u.text }); timers.push(setTimeout(() => { if (cur === u) { cur = null; ev({ kind: "tts-end", text: u.text }); u.onend && u.onend({}); } }, ttsDur[u.text] ?? 450 + 330 * u.text.split(/\s+/).length)); }, getVoices: () => [] } });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  window.webkitSpeechRecognition = window.SpeechRecognition = class {
    start() { this.onstart && this.onstart(); const ws = answer.split(/\s+/), pre = 600; ev({ kind: "stt", text: answer, ms, startsAt: Date.now() + pre });
      ws.forEach((w, i) => setTimeout(() => { this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: ws.slice(0, i + 1).join(" "), confidence: 0.92 }], { isFinal: false })] }); }, pre + (ms * (i + 1)) / (ws.length + 0.5)));
      setTimeout(() => { this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: answer, confidence: 0.93 }], { isFinal: true })] }); this.onend && this.onend(); }, pre + ms + 200); }
    stop() {} abort() {}
  };
};
const ttsMap = Object.fromEntries(Object.entries(dur).filter(([k]) => k.startsWith("tts:")).map(([k, v]) => [k.slice(4), v]));
const sttMs = dur["stt:" + SAY] ?? 500 + 300 * SAY.split(/\s+/).length;
await worker.evaluate(`(async () => { await chrome.scripting.executeScript({ target: { tabId: ${tabId} }, world: "ISOLATED", func: ${stubs.toString()}, args: [${JSON.stringify(SAY)}, ${sttMs}, ${JSON.stringify(ttsMap)}] }); })()`);

const recStart = Date.now();
const rec = await page.screencast({ path: "/tmp/film/clipE.mp4" });
const marks = []; const mark = (n) => marks.push({ n, t: Date.now() - recStart });
mark("start"); await sleep(1800);
await page.evaluate(() => { const t = document.getElementById("__txt"); t.style.opacity = 1; }); await sleep(1200);
await page.evaluate(() => { const k = document.getElementById("__keys"); k.style.opacity = 1; k.style.transform = "translateX(-50%) scale(1)"; }); mark("keys"); await sleep(1300);
await worker.evaluate(async (tabId) => { await toggle({ id: tabId }); }, tabId); mark("toggle");   // same function the Option+Shift+A command calls
await sleep(500); await page.evaluate(() => { const k = document.getElementById("__keys"); k.style.opacity = 0; k.style.transform = "translateX(-50%) scale(.6)"; });
// wait: stt happens, ask() -> server -> reply -> tts-end
const wait = async (cond, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await worker.evaluate(async (tabId) => { const r = await chrome.scripting.executeScript({ target: { tabId }, world: "ISOLATED", func: () => (window.__ev || []).map((e) => e.kind) }); return r[0].result; }, tabId); if (cond(v)) return true; await sleep(300); } return false; };
const ok = await wait((v) => v.includes("tts-end")); mark("replied"); await sleep(3200);
await rec.stop();
const events = await worker.evaluate(async (tabId) => (await chrome.scripting.executeScript({ target: { tabId }, world: "ISOLATED", func: () => window.__ev || [] }))[0].result, tabId);
fs.writeFileSync("/tmp/film/eventsE.json", JSON.stringify({ recStart, marks, events, ok }, null, 1));
await browser.close(); console.log("done E", ok, events.map((e) => e.kind + ":" + (e.text || "").slice(0, 50)));
