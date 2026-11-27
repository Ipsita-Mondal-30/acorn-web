"use client";
import Link from "next/link";
import { Memory } from "@/lib/types";

const days = (iso: string) => Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
export const dlText = (iso: string) => { const d = days(iso); return d < 0 ? "Deadline passed" : d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : `Due in ${d} days`; };
const icon: Record<string, string> = { Instagram: "📸", LinkedIn: "💼", WhatsApp: "💬", Web: "🌐", PDF: "📄", Screenshot: "🖼️", YouTube: "▶️", Note: "📝" };

export default function MemoryCard({ m, compact }: { m: Memory; compact?: boolean }) {
  const d = m.deadline ? days(m.deadline) : null;
  return (
    <Link href={`/library/${m.id}`} className="card flex flex-col gap-1.5 transition hover:border-acorn">
      <div className="flex items-center gap-2 text-xs font-bold"><span className="rounded-full bg-[#f3ead8] px-2 py-0.5">{icon[m.source]} {m.source}</span><span className="text-bark/50">{new Date(m.savedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></div>
      <h3 className="text-[15px] font-bold leading-snug">{m.title}</h3>
      {!compact && <p className="text-sm text-bark/70">{m.description}</p>}
      <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
        {m.deadline && <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${d! <= 3 ? "bg-orange-100 text-orange-800" : "bg-green-100 text-green-800"}`}>{dlText(m.deadline)}</span>}
        {m.status === "applied" && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">Applied</span>}
        {!compact && m.tags.slice(0, 3).map((t) => <span key={t} className="rounded-full bg-cream px-2 py-0.5 text-xs text-bark/70">#{t}</span>)}
      </div>
    </Link>
  );
}
