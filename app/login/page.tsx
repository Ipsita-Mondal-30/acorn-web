"use client";
import { useState } from "react";
export default function Login() {
  const [t, setT] = useState(""); const [err, setErr] = useState("");
  async function go(e: React.FormEvent) { e.preventDefault(); const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: t }) }); r.ok ? (location.href = "/") : setErr("That token is wrong."); }
  return (<form onSubmit={go} className="mx-auto mt-24 max-w-sm space-y-4 p-6 text-center">
    <h1 className="font-display text-4xl">ACORN</h1><p className="opacity-70">This Acorn is protected. Enter your access token.</p>
    <input type="password" value={t} onChange={(e) => setT(e.target.value)} className="w-full rounded-full border border-white/20 bg-transparent px-4 py-3" placeholder="ACORN_TOKEN" autoFocus />
    {err && <p className="text-red-400">{err}</p>}<button className="btn">Unlock</button></form>);
}
