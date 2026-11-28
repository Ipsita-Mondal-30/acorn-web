"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

export default function Settings() {
  const { settings, setSettings, clearAll, memories, health } = useStore();
  const [perm, setPerm] = useState("unknown");
  useEffect(() => { navigator.permissions?.query({ name: "microphone" as PermissionName }).then((p) => { setPerm(p.state); p.onchange = () => setPerm(p.state); }).catch(() => setPerm("unknown")); }, []);
  async function askMic() { try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); setPerm("granted"); } catch { setPerm("denied"); } }
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Settings</h1>
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Language & voice</h2>
        <label className="text-sm">Speech recognition language<select className="input mt-1" value={settings.lang} onChange={(e) => setSettings({ lang: e.target.value as "en-IN" | "hi-IN" })}><option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी / Hinglish</option></select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.speak} onChange={(e) => setSettings({ speak: e.target.checked })} /> Speak answers aloud</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.autoListen} onChange={(e) => setSettings({ autoListen: e.target.checked })} /> Keep listening after each answer (hands-free conversation)</label>
        <label className="text-sm">Speaking speed: {settings.rate.toFixed(1)}×<input className="w-full" type="range" min="0.7" max="1.4" step="0.1" value={settings.rate} onChange={(e) => setSettings({ rate: +e.target.value })} /></label>
        <button className="btn btn-sec self-start" onClick={() => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance("Hey! I’m Acorn. What would you like to remember today?"); u.lang = "en-IN"; u.rate = settings.rate; speechSynthesis.speak(u); }}>🔈 Test voice</button>
      </section>
      <section className="card flex flex-col gap-2"><h2 className="font-bold">Microphone</h2>
        <p className="text-sm">Permission: <b>{perm}</b></p>
        {perm === "denied" && <p className="text-sm text-orange-700">Blocked. Click the lock icon in the address bar and allow the microphone, then reload.</p>}
        <button className="btn btn-sec self-start" onClick={askMic}>Request microphone access</button></section>
      <section className="card flex flex-col gap-2"><h2 className="font-bold">Privacy & data</h2>
        <p className="text-sm text-bark/70">{memories.length} memories are stored on your Acorn server (the Docker volume), not in any cloud. Voice recordings are sent for transcription to the Whisper provider you configured (OpenAI by default) and are not stored by Acorn. Whisper: <b>{health.whisper ? "on" : "off (browser speech used)"}</b> · LLM: <b>{health.llm ? "on — relevant memories are sent to the provider to phrase answers" : "off"}</b>.</p>
        <div className="flex flex-wrap gap-2"><button className="btn btn-sec" onClick={() => { if (confirm("Delete ALL memories and reminders from this browser?")) clearAll(); }}>Delete all my memories</button><button className="btn btn-sec" onClick={() => Notification.requestPermission()}>🔔 Enable reminder notifications</button></div></section>
    </div>
  );
}
