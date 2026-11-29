"use client";
import { useEffect, useState } from "react";
import Dropzone from "@/components/Dropzone";

export default function Inbox() {
  const [shared, setShared] = useState<{ n: number; bad: number } | null>(null);
  useEffect(() => { const q = new URLSearchParams(location.search); if (q.has("shared")) setShared({ n: +(q.get("shared") || 0), bad: +(q.get("failed") || 0) }); }, []);
  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="text-4xl sm:text-5xl">One <span className="hl">inbox</span> for everything you save</h1>
        <p className="mt-2 max-w-2xl text-bark/70">Your gallery, your Instagram saves, LinkedIn posts, WhatsApp forwards — dump them here (or send them to Acorn on Telegram). Acorn reads them, pulls out deadlines and next steps, and reminds you so nothing gets forgotten.</p></div>
      {shared && <div className="card">Received from your share sheet: <b>{shared.n}</b> saved{shared.bad ? `, ${shared.bad} failed` : ""}. Find them in the Library.</div>}
      <Dropzone />
    </div>
  );
}
