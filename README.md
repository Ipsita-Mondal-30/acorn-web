# 🌰 Acorn — voice-first memory companion (web)

Say "Hey Acorn…" and find what you saved — English, हिन्दी or Hinglish. Responsive Next.js 14 + TypeScript + Tailwind web app. Web only in this phase; the engine (`lib/engine.ts`, `lib/extract.ts`, `lib/quiz.ts`) is framework-free TypeScript so it can be reused by React Native later.

## Run with Docker (no extra steps)
```bash
docker compose up --build
```
Then open **http://localhost:3737** (Chrome or Edge for voice; set `ACORN_PORT` to change the host port). No `.env` file, database or API key is required.

### Environment variables / API keys
**All optional.** Nothing is needed for the demo to work.

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | No | Enables LLM phrasing of answers (`/api/assistant`, server-side only). Without it Acorn uses its on-device rule-based engine. To use: `ANTHROPIC_API_KEY=sk-... docker compose up --build` |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-sonnet-5-5`. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | No | Reserved for the Supabase backend; **not used by the current build** (see limits below). |

## Run without Docker
```bash
npm install
npm run dev        # http://localhost:3100  (use Chrome or Edge for speech)
npm run build && npm start
```
Works with **zero configuration** (demo engine + sample data in `localStorage`). Optional env vars (`.env.example`):

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Enables LLM phrasing of answers via `/api/assistant` (server-side only). Off → rule-based engine. |
| `ANTHROPIC_MODEL` | Defaults to `claude-sonnet-5-5`. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | For the Supabase backend (see below). |

## Pages
Home · Assistant · Library · Memory detail (`/library/[id]`) · Learn (quiz) · Opportunities · Reminders · Settings.

## What works (verified in a browser, see "Testing")
- Find a saved internship and its deadline; find all system design resources; explain a saved article.
- Context-aware follow-ups ("requirements", "checklist", "remind me") with no repeated context.
- Hinglish queries, e.g. "Mujhe kal ke interview ke liye system design revise karna hai" (replies in Hinglish).
- Reminders always ask for confirmation (date + title) before being created; missing time/title → short clarification.
- Save a note/link by voice or text, then retrieve it; deadlines are extracted only when the text states a date.
- Cloze quizzes generated from your saved text (each question cites its source), typed or voice answers, scoring.
- Loading, listening, processing, speaking, empty, success and error states; editable transcript; low-confidence "Did you say…?" prompt; noise warning.
- Every answer based on saved content lists its sources; unknown queries get "I couldn't find that" — never invented content.

## What is NOT done / needs integrations (honest list)
- **Auth + Supabase are not wired into the UI.** `supabase/migrations/001_init.sql` defines the schema (RLS per user, pgvector, private storage bucket) but data lives in `localStorage`. To go multi-user: run the migration, add Supabase Auth, and replace `lib/store.tsx` persistence with Supabase queries.
- **Semantic (vector) retrieval** is not active: search is keyword/topic/source/time scoring. The `embedding` column and `match_memories()` function are ready; you need an embeddings provider and an ingestion route.
- **LLM** is optional and only rephrases answers from retrieved memories; it was **not tested** without an API key available here. Intent detection and extraction are rule-based.
- **Image/PDF text extraction (OCR)** is not implemented; files keep their name and the text you paste. Text/Markdown files are read in the browser.
- **Wake word** ("Hey Acorn" hands-free) is not in this build — the mic button starts listening and greets you. Always-on listening needs a dedicated wake-word service.
- **Phone-call / push reminders** are simulated in the browser (speaks the reminder), no real calls.
- **Speech quality** depends on the browser's engine (Chrome/Edge). Accent/noise accuracy is whatever that engine delivers; Acorn only adds confidence checks and manual correction. Real-microphone behaviour was not testable in the automated browser used for development.
- PWA install not included.

## Testing
`npx tsc --noEmit` passes and `npm run build` succeeds. Core journeys were driven through the real UI (typed input → full assistant pipeline) in a browser; see the list above.

## Wispr Flow
Wispr Flow is used as a development tool only. Record your actual usage in `docs/WISPR_FLOW_LOG.md`.
