const $ = (id) => document.getElementById(id);
chrome.storage.sync.get(["server", "token"]).then(({ server, token }) => { $("server").value = server || "http://localhost:3737"; $("token").value = token || ""; });
$("save").onclick = async () => {
  const url = $("server").value.trim().replace(/\/$/, "");
  try { const u = new URL(url); if (!/^localhost$|^127\.0\.0\.1$/.test(u.hostname)) { const ok = await chrome.permissions.request({ origins: [u.origin + "/*"] }); if (!ok) { $("msg").textContent = "Permission denied"; return; } } }
  catch { $("msg").textContent = "Invalid URL"; return; }
  await chrome.storage.sync.set({ server: url, token: $("token").value.trim() }); $("msg").textContent = "Saved ✓";
};
$("mic").onclick = async () => { try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); $("msg").textContent = "Mic works ✓"; } catch (e) { $("msg").textContent = "Mic blocked: " + e.message; } };
