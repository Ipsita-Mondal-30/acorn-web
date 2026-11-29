import { NextResponse } from "next/server";
import { ingestFile, ingestText } from "@/lib/server/ingest";
export const dynamic = "force-dynamic";
// Target of the installed web app's "Share to Acorn" entry in the Android share sheet.
export async function POST(req: Request) {
  const fd = await req.formData(); let n = 0, bad = 0;
  for (const f of fd.getAll("media")) if (f instanceof File) { const r = await ingestFile(Buffer.from(await f.arrayBuffer()), f.type, "share", f.name); r.ok ? n++ : bad++; }
  const text = String(fd.get("text") ?? ""), url = String(fd.get("url") ?? ""), title = String(fd.get("title") ?? "");
  if (text.trim() || url.trim()) { const r = await ingestText({ text, url, title }, "share"); r.ok ? n++ : bad++; }
  return NextResponse.redirect(new URL(`/inbox?shared=${n}&failed=${bad}`, req.url), 303);
}
