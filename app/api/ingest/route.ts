import { NextResponse } from "next/server";
import { ingestFile, ingestText, IngestResult } from "@/lib/server/ingest";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// POST multipart (field "file", repeatable) or JSON {text?, url?, title?}. Works from the web app,
// the PWA share sheet, iOS Shortcuts, curl — anything that can POST.
export async function POST(req: Request) {
  const results: (IngestResult & { name?: string })[] = [];
  const type = req.headers.get("content-type") || "";
  try {
    if (type.includes("multipart/form-data")) {
      const fd = await req.formData();
      for (const f of fd.getAll("file")) if (f instanceof File) results.push({ name: f.name, ...(await ingestFile(Buffer.from(await f.arrayBuffer()), f.type, "upload", f.name)) });
      const text = String(fd.get("text") ?? ""), url = String(fd.get("url") ?? "");
      if (text.trim() || url.trim()) results.push(await ingestText({ text, url, title: String(fd.get("title") ?? "") }, "upload"));
    } else {
      const b = await req.json().catch(() => ({}));
      results.push(await ingestText({ text: b.text, url: b.url, title: b.title }, "upload"));
    }
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  if (results.length === 1 && results[0].error === "Nothing to save.") return NextResponse.json({ error: "Send a file, text or url." }, { status: 400 });
  if (!results.length) return NextResponse.json({ error: "Send a file, text or url." }, { status: 400 });
  return NextResponse.json({ results });
}
