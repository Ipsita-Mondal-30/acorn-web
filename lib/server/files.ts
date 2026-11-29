import fs from "fs"; import path from "path"; import crypto from "crypto";
import { dataDir } from "./db";
const dir = () => path.join(dataDir(), "files");
export const sha256 = (b: Buffer) => crypto.createHash("sha256").update(b).digest("hex");
export const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "application/pdf": "pdf" };
export const MIME: Record<string, string> = Object.fromEntries(Object.entries(EXT).map(([m, e]) => [e, m]));
export function saveFile(buf: Buffer, mime: string): string {
  const id = sha256(buf).slice(0, 32) + "." + (EXT[mime] ?? "bin");
  fs.mkdirSync(dir(), { recursive: true }); const f = path.join(dir(), id); if (!fs.existsSync(f)) fs.writeFileSync(f, buf); return id;
}
export function readFile(id: string): { buf: Buffer; mime: string } | null {
  if (!/^[a-f0-9]{32}\.[a-z]{2,4}$/.test(id)) return null; // no path traversal
  try { return { buf: fs.readFileSync(path.join(dir(), id)), mime: MIME[id.split(".")[1]] ?? "application/octet-stream" }; } catch { return null; }
}
export function deleteFile(id?: string) { if (id && /^[a-f0-9]{32}\.[a-z]{2,4}$/.test(id)) try { fs.unlinkSync(path.join(dir(), id)); } catch { /* already gone */ } }
