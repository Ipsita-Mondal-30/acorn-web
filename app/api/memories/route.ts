import { NextResponse } from "next/server";
import { addMemory } from "@/lib/server/db";
import { buildMemory } from "@/lib/extract";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  let b: { title?: string; content?: string; url?: string; source?: never; type?: never };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Bad JSON" }, { status: 400 }); }
  const content = (b.content ?? "").toString(); const url = b.url?.toString();
  if (!content.trim() && !url) return NextResponse.json({ error: "content or url required" }, { status: 400 });
  if (url && !/^https?:\/\/\S+$/i.test(url)) return NextResponse.json({ error: "invalid url" }, { status: 400 });
  return NextResponse.json(addMemory(buildMemory({ title: b.title?.toString(), content: content || url!, url })));
}
