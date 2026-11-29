import { readFile } from "@/lib/server/files";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const f = readFile(params.id); if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.buf), { headers: { "content-type": f.mime, "cache-control": "private, max-age=31536000, immutable", "content-disposition": "inline" } });
}
