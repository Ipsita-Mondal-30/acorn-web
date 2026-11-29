"use client";
import Link from "next/link";
import { Memory } from "@/lib/types";

const days = (iso: string) => Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
export const dlText = (iso: string) => { const d = days(iso); return d < 0 ? "Deadline passed" : d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : `Due in ${d} days`; };
const icon: Record<string, string> = { Instagram: "📸", LinkedIn: "💼", WhatsApp: "💬", Web: "🌐", PDF: "📄", Screenshot: "🖼️", YouTube: "▶️", Note: "📝" };
const tone: Record<string, string> = { Instagram: "bg-pinky", LinkedIn: "bg-indigo2 !text-white", WhatsApp: "bg-mint", Web: "bg-sun", PDF: "bg-sun", Screenshot: "bg-pinky", YouTube: "bg-indigo2 !text-white", Note: "bg-mint" };

export default function MemoryCard({ m, compact }: { m: Memory; compact?: boolean }) {
  const d = m.deadline ? days(m.deadline) : null;
  return (
    <Link href={`/library/${m.id}`} className={`flex flex-col gap-1.5 rounded-3xl p-4 text-[#1f1f1f] transition hover:-translate-y-1 hover:rotate-[-.5deg] ${tone[m.source] ?? "bg-sun"}`}>
      <div className="flex items-center gap-2 text-xs font-bold"><span className="rounded-full bg-black/15 px-2 py-0.5">{icon[m.source]} {m.source}</span>{m.kind && m.kind !== "other" && <span className="rounded-full border border-black/30 px-2 py-0.5">{m.kind}</span>}<span className="opacity-60">{new Date(m.savedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></div>
      {m.fileId && /\.(jpg|png|webp|gif)$/.test(m.fileId) && !compact && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/files/${m.fileId}`} alt="" loading="lazy" className="h-28 w-full rounded-2xl object-cover object-top" />}
      <h3 className="text-[15px] font-extrabold leading-snug">{m.title}</h3>
      {!compact && <p className="text-sm opacity-80">{m.description}</p>}
      {!compact && m.action && <p className="text-sm font-bold">→ {m.action}</p>}
      <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
        {m.deadline && <span className={`rounded-full border-2 border-dashed border-[#1f1f1f] px-2 py-0.5 text-xs font-extrabold ${d! <= 3 ? "bg-[#ffb4a2]" : "bg-white/60"}`}>{dlText(m.deadline)}</span>}
        {m.status === "applied" && <span className="rounded-full bg-[#1f1f1f] px-2 py-0.5 text-xs font-bold text-white">Applied ✓</span>}
        {!compact && m.tags.slice(0, 3).map((t) => <span key={t} className="rounded-full bg-black/10 px-2 py-0.5 text-xs">#{t}</span>)}
      </div>
    </Link>
  );
}
