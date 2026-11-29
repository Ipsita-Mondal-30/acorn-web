// Acorn service worker: hotkey, server calls, reminder notifications.
const DEFAULT_SERVER = "http://localhost:3737";
// Every call to the Acorn server goes through here so an optional access token (ACORN_TOKEN) is sent.
async function sfetch(url, init = {}) {
  const { token } = await chrome.storage.sync.get("token");
  return fetch(url, token ? { ...init, headers: { ...(init.headers || {}), "x-acorn-token": token } } : init);
}
const server = async () => ((await chrome.storage.sync.get("server")).server || DEFAULT_SERVER).replace(/\/$/, "");

async function toggle(tab) {
  if (!tab || !tab.id) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
  } catch (e) {
    notify("Acorn can’t run on this page", "Browser pages (chrome://, the Web Store) block extensions. Open a normal website and try again.");
  }
}
chrome.commands.onCommand.addListener(async (cmd) => { if (cmd === "toggle-acorn") { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); toggle(tab); } });
chrome.action.onClicked.addListener(toggle);

function notify(title, message) {
  chrome.notifications.create({ type: "basic", iconUrl: "icon128.png", title, message: String(message).slice(0, 300) });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("poll", { periodInMinutes: 1 });
  chrome.contextMenus.create({ id: "save", title: "Save to Acorn", contexts: ["selection", "page", "link"] });
  chrome.runtime.openOptionsPage();
});
chrome.runtime.onStartup.addListener(() => chrome.alarms.create("poll", { periodInMinutes: 1 }));

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    const body = { title: tab?.title, content: info.selectionText || info.linkUrl || tab?.title || "", url: info.linkUrl || info.pageUrl };
    const r = await sfetch(`${await server()}/api/memories`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || r.status);
    notify("Saved to Acorn", j.memory.title + (j.memory.deadline ? " — deadline found, reminders set" : ""));
  } catch (e) { notify("Acorn couldn’t save", "Is the Acorn server running? (" + e.message + ")"); }
});

// Poll the server for due reminders and show desktop notifications.
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== "poll") return;
  try {
    const r = await sfetch(`${await server()}/api/reminders/due`, { method: "POST" });
    const { due } = await r.json();
    due.forEach((x) => notify("🌰 Acorn reminder", x.title));
  } catch (_) { /* server offline: try again next minute */ }
});

// Content-script requests are proxied here so the page never talks to the server directly.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    const base = await server();
    try {
      if (msg.type === "snap") {
        try { sendResponse({ ok: true, shot: await chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "jpeg", quality: 60 }) }); }
        catch (e) { sendResponse({ ok: false, error: String(e.message || e) }); }
      } else if (msg.type === "transcribe") {
        const bin = Uint8Array.from(atob(msg.b64), (c) => c.charCodeAt(0));
        const fd = new FormData(); fd.append("audio", new Blob([bin], { type: msg.mime || "audio/webm" }), "audio.webm");
        const r = await sfetch(`${base}/api/transcribe`, { method: "POST", body: fd });
        sendResponse({ ok: r.ok, status: r.status, ...(await r.json()) });
      } else if (msg.type === "health") { const r = await sfetch(`${base}/api/health`); sendResponse({ ok: r.ok, ...(await r.json()) }); }
      else if (msg.type === "ask") {
        const r = await sfetch(`${base}/api/ask`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: msg.text, ctx: msg.ctx, page: msg.page, screenshot: msg.screenshot }) });
        sendResponse({ ok: r.ok, ...(await r.json()) });
      } else if (msg.type === "openTab") { chrome.tabs.create({ url: msg.url.startsWith("http") ? msg.url : base + msg.url }); sendResponse({ ok: true }); }
      else if (msg.type === "notify") { notify(msg.title, msg.message); sendResponse({ ok: true }); }
    } catch (e) { sendResponse({ ok: false, error: "Can’t reach the Acorn server at " + base + ". Is `docker compose up` running?" }); }
  })();
  return true;
});
