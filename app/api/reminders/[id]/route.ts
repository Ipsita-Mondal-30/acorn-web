import { NextResponse } from "next/server";
import { db, persist } from "@/lib/server/db";
export const dynamic = "force-dynamic";
type P = { params: { id: string } };
export async function PATCH(req: Request, { params }: P) {
  const r = db().reminders.find((x) => x.id === params.id); if (!r) return NextResponse.json({ error: "not found" }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  if (typeof b.done === "boolean") r.done = b.done;
  if (typeof b.due === "number") { r.due = b.due; r.notified = false; }
  if (typeof b.notified === "boolean") r.notified = b.notified;
  persist(); return NextResponse.json(r);
}
export async function DELETE(_: Request, { params }: P) { const d = db(); d.reminders = d.reminders.filter((x) => x.id !== params.id); persist(); return NextResponse.json({ ok: true }); }
