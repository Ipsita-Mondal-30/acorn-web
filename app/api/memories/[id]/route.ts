import { NextResponse } from "next/server";
import { db, persist } from "@/lib/server/db";
import { deleteFile } from "@/lib/server/files";
export const dynamic = "force-dynamic";
type P = { params: { id: string } };
export async function PATCH(req: Request, { params }: P) {
  const d = db(); const m = d.memories.find((x) => x.id === params.id); if (!m) return NextResponse.json({ error: "not found" }, { status: 404 });
  const b = await req.json().catch(() => ({})); if (b.status === "saved" || b.status === "applied") m.status = b.status; persist(); return NextResponse.json(m);
}
export async function DELETE(_: Request, { params }: P) {
  const d = db(); const gone = d.memories.find((x) => x.id === params.id); d.memories = d.memories.filter((x) => x.id !== params.id);
  if (gone?.fileId && !d.memories.some((x) => x.fileId === gone.fileId)) deleteFile(gone.fileId);
   d.reminders = d.reminders.filter((r) => r.memoryId !== params.id); persist(); return NextResponse.json({ ok: true });
}
