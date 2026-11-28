# 🌰 Acorn — voice memory that follows you around the web

Press a shortcut on **any page** (LinkedIn, YouTube, Instagram, LeetCode…), say what you want, and Acorn remembers or recalls it. Speech-to-text by **Whisper**. English, हिन्दी and Hinglish.

- *"Save this post"* on LinkedIn → saved with its text; if the post says **"2 days left"** / **"apply by 30 Nov"** / **"last date 15/12/2026"**, Acorn extracts the deadline and creates reminders: an immediate heads-up if it's ≤ 2 days away, plus 9 am the day before and the day of.
- *"Save this"* on a YouTube video → saved with the **timestamp** you were at.
- On a DSA problem: *"Did I save anything for this question?"* → searches your memory using the page you're on.
- *"Anything I need to remember today?"* → due reminders and deadlines.
- Reminders arrive as **desktop notifications** from the extension, wherever you are.

No sample data: Acorn starts empty and only knows what you save.

## Run (no extra steps)
```bash
docker compose up --build
```
Open **http://localhost:3737** (web app: library, opportunities, learning/quiz, reminders, settings). Data persists in the `acorn-data` Docker volume.

## Install the browser extension (Chrome / Edge / Brave)
1. `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select the `extension/` folder.
2. Press **Option+Shift+A** (Alt+Shift+A on Windows/Linux) on any website. (Cmd+A / Cmd+S can't be used — the browser owns them for select-all / save. Change the key at `chrome://extensions/shortcuts`.)
3. First use on a site: allow the microphone for that site.
4. Right-click → **Save to Acorn** also works without speaking. On a busy feed (LinkedIn), **select the post text first** so Acorn saves that post rather than the page's first post.

## Environment variables / API keys (all optional)
| Variable | Needed for | Notes |
|---|---|---|
| `OPENAI_API_KEY` | **Whisper** speech-to-text | Server-side only. Without it, Acorn falls back to the browser's built-in speech recognition (Chrome/Edge). |
| `WHISPER_URL` | Self-hosted Whisper | Any OpenAI-compatible `/v1/audio/transcriptions` endpoint (e.g. faster-whisper-server) instead of OpenAI. |
| `WHISPER_MODEL` | Model name | default `whisper-1` |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | LLM phrasing of answers | Rule-based intent engine works without it; with it, answers are re-phrased strictly from retrieved memories. |
| `ACORN_PORT` | host port | default `3737` |
| `TZ` | reminder times | default `Asia/Kolkata` |

Set them in a `.env` file next to `docker-compose.yml` (see `.env.example`), e.g. `OPENAI_API_KEY=sk-... docker compose up --build`.

## Architecture
`extension/` (MV3: hotkey, overlay, recorder, notifications) → `Next.js API` (`/api/transcribe` Whisper proxy, `/api/ask` intent engine, `/api/memories`, `/api/reminders`) → JSON store in `/data`. The web app uses the same API. Engine: `lib/engine.ts` (intents), `lib/extract.ts` (deadlines + reminder policy), `lib/quiz.ts`.

## Honest status
- **Verified by running:** the Docker build/start; saving a page via `/api/ask` with page context; relative-deadline extraction ("2 days left") and reminder creation; due-reminder delivery endpoint; "anything today?"; "related to this page" search; Whisper route returns a clear 503 when unconfigured; type-check and build pass; extension JS passes syntax checks.
- **NOT verified (needs your machine):** the extension in real Chrome (hotkey, overlay, mic capture, notifications), and Whisper transcription itself — no OpenAI key or microphone was available during development. Expect to fix small issues on first load.
- **Hinglish + Whisper:** Whisper auto-detects language; accuracy on code-mixed speech is decent but not perfect — you can edit the transcript in the web app.
- **Scraping limits:** page text comes from the DOM (LinkedIn/Instagram change their markup often). Selecting text first is the most reliable.
- **No login / single user.** Anyone who can reach port 3737 can read your memories — don't expose it publicly. A multi-user Supabase schema is in `supabase/migrations` but is not wired in.
- **Semantic (vector) search** is not active; search is keyword/topic/source/time based. Image/PDF OCR is not implemented. Reminders are desktop notifications, not phone calls.
- **Privacy:** audio is sent to the Whisper provider you configure; if an LLM key is set, the few relevant memories are sent to that provider.

## Wispr Flow
A development tool only (not part of Acorn's runtime). Record your actual usage in `docs/WISPR_FLOW_LOG.md`.
