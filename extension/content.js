// Acorn overlay: injected on demand by the hotkey. Records speech, asks the Acorn server, speaks the answer.
(() => {
  if (window.__acornLoaded) return; window.__acornLoaded = true;
  const send = (m) => new Promise((res) => chrome.runtime.sendMessage(m, (r) => res(r || { ok: false, error: chrome.runtime.lastError?.message })));

  /* ---------- what is the user looking at? ---------- */
  const meta = (n) => document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content || "";
  const main = () => ((document.querySelector("article") || document.querySelector("main") || document.body).innerText || "").replace(/\n{3,}/g, "\n\n").slice(0, 8000);
  function getPage() {
    const selection = String(getSelection() || "").trim().slice(0, 8000); const host = location.hostname;
    let title = meta("og:title") || document.title, text = "", timestamp;
    if (/youtube\.com/.test(host)) {
      title = document.querySelector("ytd-watch-metadata h1")?.innerText || title;
      text = document.querySelector("#description-inner")?.innerText || meta("og:description");
      const v = document.querySelector("video"); if (v && isFinite(v.currentTime)) timestamp = v.currentTime;
    } else if (/linkedin\.com/.test(host)) {
      title = document.title.replace(/^\(\d+\)\s*/, "").replace(/\s*\|\s*LinkedIn$/, "") || title;
      // LinkedIn changes class names often: anchor on the "About the job" heading, then fall back to known classes.
      const h = [...document.querySelectorAll("h1,h2,h3,span,p,div")].find((e) => e.children.length === 0 && /^about the job$/i.test(e.textContent.trim()));
      let c = h; while (c && c.parentElement && (c.innerText || "").length < 400) c = c.parentElement;
      text = (h && c?.innerText) || document.querySelector(".jobs-description__content, .jobs-description, .feed-shared-update-v2__description, .update-components-text")?.innerText || main();
    } else if (/instagram\.com/.test(host)) text = meta("og:description") || main();
    else text = main();
    return { url: location.href, title: title.trim().slice(0, 300), text, selection, timestamp };
  }

  /* ---------- UI ---------- */
  const host = document.createElement("div"); host.style.cssText = "all:initial;position:fixed;z-index:2147483647;right:16px;bottom:16px";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
    #box{width:380px;max-height:70vh;overflow:auto;background:#faf8f2;color:#111;border:3px solid #111;border-radius:28px;padding:16px;box-shadow:6px 6px 0 rgba(17,17,17,.25);font-size:15px;line-height:1.4}
    .row{display:flex;align-items:center;gap:10px}.sp{flex:1}
    h1{font:700 24px "Comic Neue","Comic Sans MS","Chalkboard SE",system-ui,sans-serif;letter-spacing:-.01em;margin:0}h1 b{color:#111;font-weight:700;background:#ffd85a;border-radius:8px;padding:0 4px}
    button{font:inherit;cursor:pointer;border:2px solid #111;border-radius:999px;padding:6px 12px;background:#ffd85a;color:#111;font-weight:700}
    button.sec{background:#fff;color:#111}
    #orb{width:68px;height:68px;font-size:30px;padding:0;background:#ffd85a;box-shadow:3px 3px 0 #111}
    #orb.rec{background:#9bc995;animation:p 1s infinite}#orb.busy{background:#c9d3f7}
    @keyframes p{50%{transform:scale(1.08)}}
    #st{font-weight:800;font-size:17px}#hint{color:#555;font-size:12px;min-height:16px}
    input{width:100%;padding:9px 12px;border-radius:16px;border:2px solid #111;background:#fff;color:#111;font:inherit;margin-top:10px}
    .msg{margin-top:8px;padding:9px 12px;border-radius:16px;background:#fff;border:2px solid #111;white-space:pre-wrap}.msg.u{background:#c9d3f7}.msg.err{background:#f7c9bd}
    .card{display:block;margin-top:6px;padding:7px 12px;border-radius:14px;background:#ffd85a;border:2px solid #111;color:#111;text-decoration:none;font-weight:700;font-size:13px}
    .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  </style>
  <div id="box" hidden>
    <div class="row"><h1>A<b>C</b>ORN</h1><span class="sp"></span><button class="sec" id="x" aria-label="Close">✕</button></div>
    <div class="row" style="margin-top:8px"><button id="orb" aria-label="Talk">🎙️</button><div><div id="st">Ready</div><div id="hint"></div></div></div>
    <form id="f"><input id="in" placeholder="…or type: “save this post”"></form>
    <div class="chips"><button class="sec" data-q="save this page">💾 Save this page</button><button class="sec" data-q="take a screenshot and save this">📸 Screenshot &amp; save</button><button class="sec" data-q="did I save anything related to this?">🔎 Related to this?</button><button class="sec" data-q="anything I need to remember today?">📅 Today</button></div>
    <div id="log"></div>
  </div>`;
  document.documentElement.appendChild(host);
  const $ = (s) => root.querySelector(s); const box = $("#box"), orb = $("#orb"), st = $("#st"), hint = $("#hint"), log = $("#log"), inp = $("#in");
  let ctx = {}, open = false, recorder = null, sr = null, busy = false;
  const status = (t, h = "", cls = "") => { st.textContent = t; hint.textContent = h; orb.className = cls; orb.textContent = cls === "rec" ? "⏹" : cls === "busy" ? "⏳" : "🎙️"; };
  const add = (cls, text) => { const d = document.createElement("div"); d.className = "msg " + cls; d.textContent = text; log.appendChild(d); box.scrollTop = box.scrollHeight; return d; };

  function speak(text) {
    return new Promise((res) => {
      if (!("speechSynthesis" in window)) return res(); speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = /[ऀ-ॿ]/.test(text) ? "hi-IN" : "en-IN"; u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
    });
  }

  /* ---------- ask the server ---------- */
  async function ask(text) {
    text = text.trim(); if (!text || busy) return; busy = true; inp.value = ""; add("u", text); status("Thinking…", "", "busy");
    // Capture the page (hide Acorn's own box for a moment so it isn't in the picture).
    let screenshot, shotErr;
    if (/save|remember|screenshot|yaad|rakh|capture/i.test(text) || (getPage().text || "").length < 300) {
      const was = box.hidden; box.hidden = true; await new Promise((r) => setTimeout(r, 120));
      const sn = await send({ type: "snap" }); box.hidden = was;
      if (sn.ok) screenshot = sn.shot; else shotErr = sn.error;
    }
    const r = await send({ type: "ask", text, ctx, page: getPage(), screenshot });
    busy = false;
    if (!r.ok) { add("err", r.error || "Something went wrong."); status("Error", "Check that the Acorn server is running."); return; }
    const { reply, navigate = [], cardInfo = [] } = r; ctx = reply.ctx || {};
    const m = add("", reply.text);
    if (screenshot) { const n = document.createElement("div"); n.className = "hint"; n.textContent = r.screenshotRead ? "📸 Screenshot captured and read" : "📸 Screenshot captured (no extra text found)"; m.appendChild(n); }
    else if (shotErr) { const n = document.createElement("div"); n.className = "hint"; n.textContent = "Couldn’t take a screenshot: " + shotErr; m.appendChild(n); }
    cardInfo.forEach((c) => { const a = document.createElement("a"); a.className = "card"; a.textContent = `${c.title} · ${c.source}`; a.href = c.url || "#"; a.target = "_blank"; if (!c.url) a.onclick = (e) => { e.preventDefault(); send({ type: "openTab", url: "/library/" + c.id }); }; m.appendChild(a); });
    if (reply.follow?.length) { const ch = document.createElement("div"); ch.className = "chips"; reply.follow.forEach(([l, q]) => { const b = document.createElement("button"); b.className = "sec"; b.textContent = l; b.onclick = () => q.startsWith("__nav:") ? send({ type: "openTab", url: q.slice(6) }) : ask(q); ch.appendChild(b); }); m.appendChild(ch); }
    navigate.forEach((h) => send({ type: "openTab", url: h }));
    status("Speaking…", "", ""); await speak(reply.say || reply.text); status("Ready", "Press the shortcut or tap the mic to continue");
    if (reply.listenAfter && open) startListening();
  }

  /* ---------- listening: Whisper via server if configured, else browser speech ---------- */
  async function startListening() {
    if (recorder || sr || busy) return; speechSynthesis.cancel();
    const h = await send({ type: "health" });
    if (!h.ok) { add("err", h.error || "Can’t reach the Acorn server."); return status("Error", "Is the Acorn server running?"); }
    h.whisper ? recordWhisper() : recognizeBrowser();
  }
  async function recordWhisper() {
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } }); }
    catch { add("err", "Microphone blocked on this site. Click the lock icon in the address bar → allow microphone, then press the shortcut again."); return status("Mic blocked"); }
    const rec = new MediaRecorder(stream); const chunks = []; const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize); const t0 = performance.now(); let heard = false, last = t0, floor = 1, done = false;
    const finish = () => { if (!done) { done = true; if (rec.state !== "inactive") rec.stop(); } };
    (function loop() { if (done) return; an.getByteTimeDomainData(buf); let s = 0; for (const b of buf) { const x = (b - 128) / 128; s += x * x; } const rms = Math.sqrt(s / buf.length), now = performance.now();
      floor = Math.min(floor, rms + 1e-4); if (now - t0 > 1500 && floor > 0.06) hint.textContent = "It’s noisy here — speak closer to the mic.";
      if (rms > Math.max(0.025, floor * 3)) { heard = true; last = now; }
      if ((heard && now - last > 1300) || now - t0 > 30000 || (!heard && now - t0 > 9000)) return finish(); requestAnimationFrame(loop); })();
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); ac.close().catch(() => {}); recorder = null;
      if (!heard) return status("Ready", "I didn’t hear anything — tap the mic to try again.");
      status("Transcribing…", "", "busy");
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" }); const b64 = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
      const r = await send({ type: "transcribe", b64, mime: blob.type });
      if (!r.ok) { add("err", r.error || "Transcription failed."); return status("Error"); }
      if (!r.text) return status("Ready", "I couldn’t make that out — please say it again.");
      ask(r.text);
    };
    recorder = { stop: finish }; rec.start(); status("Listening…", "Speak naturally — I stop when you pause.", "rec");
  }
  function recognizeBrowser() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { add("err", "This browser has no speech recognition. Type instead."); return status("Ready"); }
    const r = new SR(); r.lang = "en-IN"; r.interimResults = true; let fin = ""; sr = r;
    r.onstart = () => status("Listening…", "Browser speech recognition", "rec");
    r.onresult = (e) => { let t = ""; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript; else t += e.results[i][0].transcript; } inp.value = (fin + t).trim(); };
    r.onerror = (e) => { add("err", e.error === "not-allowed" ? "Microphone blocked on this site." : "Speech error: " + e.error); };
    r.onend = () => { sr = null; if (fin.trim()) ask(fin); else status("Ready", "I didn’t catch that — tap the mic to try again."); };
    r.start();
  }
  const stopListening = () => { recorder?.stop(); try { sr?.stop(); } catch (_) {} };

  /* ---------- wiring ---------- */
  function show() { open = true; box.hidden = false; }
  function hide() { open = false; box.hidden = true; stopListening(); speechSynthesis.cancel(); }
  orb.onclick = () => (recorder || sr ? stopListening() : startListening());
  $("#x").onclick = hide;
  $("#f").onsubmit = (e) => { e.preventDefault(); ask(inp.value); };
  root.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => ask(b.dataset.q)));
  document.addEventListener("keydown", (e) => { if (open && e.key === "Escape") hide(); }, true);
  chrome.runtime.onMessage.addListener((m) => {
    if (m.type !== "toggle") return;
    if (!open) { show(); startListening(); } else if (recorder || sr) stopListening(); else hide();
  });
})();
