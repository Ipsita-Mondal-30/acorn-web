"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ChatMsg, Memory, Reminder, Settings } from "./types";
import { Ctx, Reply } from "./engine";
import { useRouter } from "next/navigation";

const DEFAULT_SETTINGS: Settings = { lang: "en-IN", speak: true, rate: 1, autoListen: false };
interface Health { whisper: boolean; llm: boolean }
interface Store {
  memories: Memory[]; reminders: Reminder[]; settings: Settings; health: Health; hydrated: boolean; offline: boolean; chat: ChatMsg[]; busy: boolean;
  refresh: () => Promise<void>;
  addMemoryRaw: (p: { title?: string; content: string; url?: string }) => Promise<Memory | null>;
  updateMemory: (id: string, p: Partial<Memory>) => void; deleteMemory: (id: string) => void;
  addReminder: (r: { title: string; due: number; memoryId?: string }) => void; patchReminder: (id: string, p: Partial<Reminder>) => void; deleteReminder: (id: string) => void;
  setSettings: (p: Partial<Settings>) => void; clearAll: () => void;
  send: (text: string, opts?: { confidence?: number }) => Promise<Reply | null>;
  pushAcorn: (text: string, extra?: Partial<ChatMsg>) => void; clearChat: () => void;
}
const Ctx_ = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx_); if (!s) throw new Error("StoreProvider missing"); return s; };
const j = (method: string, body?: unknown) => ({ method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState({ memories: [] as Memory[], reminders: [] as Reminder[], settings: DEFAULT_SETTINGS, health: { whisper: false, llm: false } });
  const [hydrated, setHydrated] = useState(false); const [offline, setOffline] = useState(false);
  const [chat, setChat] = useState<ChatMsg[]>([]); const [busy, setBusy] = useState(false);
  const ctxRef = useRef<Ctx>({});

  const refresh = useCallback(async () => {
    try { const r = await fetch("/api/state", { cache: "no-store" }); if (!r.ok) throw new Error(); const d = await r.json(); setData({ memories: d.memories, reminders: d.reminders, settings: { ...DEFAULT_SETTINGS, ...d.settings }, health: d.health }); setOffline(false); }
    catch { setOffline(true); } finally { setHydrated(true); }
  }, []);
  useEffect(() => { refresh(); const t = setInterval(refresh, 6000); return () => clearInterval(t); }, [refresh]);

  // Browser notifications for due reminders while the web app is open (the extension does this everywhere else)
  useEffect(() => {
    const t = setInterval(async () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      try { const r = await fetch("/api/reminders/due", { method: "POST" }); const { due } = await r.json(); due.forEach((x: Reminder) => new Notification("🌰 Acorn reminder", { body: x.title })); if (due.length) refresh(); } catch {}
    }, 30000); return () => clearInterval(t);
  }, [refresh]);

  const pushAcorn = useCallback((text: string, extra: Partial<ChatMsg> = {}) => setChat((c) => [...c, { id: "a" + Date.now() + Math.random(), role: "acorn", text, ...extra }]), []);

  const send = useCallback(async (text: string, opts?: { confidence?: number }): Promise<Reply | null> => {
    const t = text.trim(); if (!t) return null;
    if (t.startsWith("__nav:")) { router.push(t.slice(6)); return null; }
    setChat((c) => [...c, { id: "u" + Date.now(), role: "user", text: t }]); setBusy(true);
    try {
      if ((opts?.confidence ?? 1) < 0.6 && !ctxRef.current.pending) {
        ctxRef.current = { ...ctxRef.current, pending: { type: "confirmHeard", text: t } };
        const r: Reply = { text: `I’m not sure I heard that right. Did you say “${t}”? Say yes, repeat it, or edit the text below.`, say: `Did you say ${t}?`, ctx: ctxRef.current, follow: [["Yes, that’s right", "yes"]], listenAfter: true };
        pushAcorn(r.text, { follow: r.follow }); return r;
      }
      const res = await fetch("/api/ask", j("POST", { text: t, ctx: ctxRef.current }));
      if (!res.ok) throw new Error("ask failed");
      const { reply, navigate }: { reply: Reply; navigate: string[] } = await res.json();
      ctxRef.current = reply.ctx; pushAcorn(reply.text, { cards: reply.cards, follow: reply.follow, sources: reply.sources });
      refresh(); navigate.forEach((h) => router.push(h)); return reply;
    } catch (e) { console.error(e); pushAcorn("I couldn’t reach the Acorn server. Check that it’s running, then try again.", { error: true }); return null; }
    finally { setBusy(false); }
  }, [pushAcorn, refresh, router]);

  const value = useMemo<Store>(() => ({
    ...data, hydrated, offline, chat, busy, refresh, send, pushAcorn,
    addMemoryRaw: async (p) => { const r = await fetch("/api/memories", j("POST", p)); if (!r.ok) return null; const d = await r.json(); await refresh(); return d.memory; },
    updateMemory: (id, p) => { setData((d) => ({ ...d, memories: d.memories.map((m) => (m.id === id ? { ...m, ...p } : m)) })); fetch(`/api/memories/${id}`, j("PATCH", p)); },
    deleteMemory: (id) => { setData((d) => ({ ...d, memories: d.memories.filter((m) => m.id !== id) })); fetch(`/api/memories/${id}`, j("DELETE")).then(refresh); },
    addReminder: (r) => { fetch("/api/reminders", j("POST", r)).then(refresh); },
    patchReminder: (id, p) => { setData((d) => ({ ...d, reminders: d.reminders.map((r) => (r.id === id ? { ...r, ...p } : r)) })); fetch(`/api/reminders/${id}`, j("PATCH", p)); },
    deleteReminder: (id) => { setData((d) => ({ ...d, reminders: d.reminders.filter((r) => r.id !== id) })); fetch(`/api/reminders/${id}`, j("DELETE")); },
    setSettings: (p) => { setData((d) => ({ ...d, settings: { ...d.settings, ...p } })); fetch("/api/settings", j("PUT", p)); },
    clearAll: () => { fetch("/api/state", j("DELETE")).then(refresh); setChat([]); ctxRef.current = {}; },
    clearChat: () => { setChat([]); ctxRef.current = {}; },
  }), [data, hydrated, offline, chat, busy, refresh, send, pushAcorn]);
  return <Ctx_.Provider value={value}>{children}</Ctx_.Provider>;
}
