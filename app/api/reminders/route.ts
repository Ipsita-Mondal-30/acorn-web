import { NextResponse } from "next/server";
import { addReminder } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b.title !== "string" || !b.title.trim() || typeof b.due !== "number") return NextResponse.json({ error: "title and due required" }, { status: 400 });
  return NextResponse.json(addReminder({ title: b.title.slice(0, 200), due: b.due, memoryId: b.memoryId }));
}
