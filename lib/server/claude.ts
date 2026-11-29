// Thin Claude (Anthropic Messages API) client. Server-side only; the key never reaches the browser.
export const llmOn = () => !!process.env.ANTHROPIC_API_KEY;
export const MODEL = () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

export async function claude(content: unknown[] | string, opts: { system?: string; max?: number } = {}): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY; if (!key) throw new Error("ANTHROPIC_API_KEY is not set");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST", headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL(), max_tokens: opts.max ?? 1200, system: opts.system, messages: [{ role: "user", content }] }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!r.ok) { const t = await r.text().catch(() => ""); throw new Error(`Claude API ${r.status}: ${t.slice(0, 200)}`); }
  const j = await r.json();
  return (j.content?.find((c: { type: string }) => c.type === "text")?.text ?? "").trim();
}
export function parseJson<T>(s: string): T | null {
  const m = s.match(/\{[\s\S]*\}/); if (!m) return null;
  try { return JSON.parse(m[0]) as T; } catch { return null; }
}
