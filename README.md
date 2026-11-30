# 🌰 Acorn: say it once, and it remembers

**A voice-first memory and reminder companion for India (English, हिन्दी, Hinglish).**
You screenshot a slide, save a reel, like a LinkedIn job, forward something on WhatsApp. Then it is scattered across your gallery, your socials and your chats, and you forget it, even when it has a deadline.

Acorn collects all of it into one inbox, **reads it** (deadline, company, next step), and then **comes after you**: deadline reminders and a morning digest on your phone, items you saved and never opened, and even a **voice-agent call** that quizzes you on what you saved.

<p align="center">
  <img src="docs/screenshots/chrome-extension.png" alt="The Acorn Chrome extension open on a web page: the user said 'bookmark this article' and Acorn saved it" width="820">
</p>

## Screenshots

| | |
|---|---|
| ![Inbox reading a screenshot](docs/screenshots/inbox-read.png)<br>**Inbox.** Drop a screenshot; Claude reads the deadline and the next step. | ![Assistant answering by voice or text](docs/screenshots/assistant.png)<br>**Ask by voice or text.** Answers come only from what you saved, with the source. |
| ![Library](docs/screenshots/library.png)<br>**Library.** Everything you saved, with thumbnails, kind and deadline. | ![Item detail](docs/screenshots/library-detail.png)<br>**Detail.** The original screenshot next to the extracted facts. |
| ![Voice agent ringing](docs/screenshots/voice-call-ringing.png)<br>**Voice agent.** "Acorn is calling…" (prototype, runs in the browser). | ![Voice agent quiz](docs/screenshots/voice-call-quiz.png)<br>**Quiz by voice.** Questions are written only from your saved notes, and your spoken answers are graded. |
| ![Reminders](docs/screenshots/reminders.png)<br>**Reminders.** Deadlines become reminders automatically. | |

## Features

- **Capture from anywhere**
  - **Chrome extension:** press **Option+Shift+A** (Alt+Shift+A on Windows/Linux) on any page and say *"bookmark this article"*. Works on LinkedIn, YouTube (saves the timestamp), Instagram, LeetCode and any other page.
  - **Telegram bot:** send or forward a screenshot, photo, PDF, link or text.
  - **Android share sheet** (install Acorn as an app), an **iPhone Shortcut**, and the **Inbox** page (drag-drop or paste many files at once).
- **It reads what you save.** Claude vision turns a screenshot or PDF into a title, kind (job, scholarship, event, concept, question…), summary, deadline, company and one next action. If there is no key, the file is still stored and Acorn says plainly that it could not read it. It never makes up text.
- **It comes after you.** A server-side clock (works with every browser closed) pushes reminders to Telegram on time, sends a **morning digest**, and resurfaces items you saved 7+ days ago and never opened, once each.
- **Ask in plain language** (typed, spoken, or on Telegram): *"anything due tomorrow?"*, *"did I save a question on binary search?"*, *"कल क्या डेडलाइन है?"*. Answers come only from your saves, with sources, or **"I don't have that"**. No guessing.
- **Voice-agent call (prototype).** Open **Call**: Acorn "phones" you in the browser, picks something you saved (say BFS and DFS), asks three questions written **only from those notes**, listens, and grades your spoken answers. Hang up early and it prepares a follow-up email ("want to schedule a call later?"); one tap books a real Acorn reminder.
- **DSA concept linking.** On a concept page, ask *"have I saved any question for this concept?"* and Acorn maps it to your saved LeetCode/GFG questions across 14 pattern families.
- **Hindi and Hinglish.** Devanagari from Hindi speech recognition ("कल क्या डेडलाइन है?") and romanised Hinglish both work.

## Quick start

You need [Docker](https://docs.docker.com/get-docker/) with Compose. **No keys and no `.env` are required**: the app starts and shows its main screen, and any feature that needs a key shows "key not set".

```bash
git clone https://github.com/Ipsita-Mondal-30/acorn-web.git
cd acorn-web
docker compose up --build
```

Open **http://localhost:3737**. Your data (memories and original files) lives in the `acorn-data` Docker volume.

### Turn on the AI (recommended)

```bash
cp .env.example .env
# edit .env and set ANTHROPIC_API_KEY=sk-ant-...   (get one at console.anthropic.com)
docker compose up -d
```

With the key set, Acorn reads screenshots and PDFs, extracts deadlines, phrases grounded answers and writes the call-agent quiz. Without it, saving, searching by keyword and reminders still work.

### Run without Docker

```bash
npm install
npm run dev          # http://localhost:3100
```

Set the same variables in your shell or a `.env` file first, e.g. `ANTHROPIC_API_KEY=sk-ant-... npm run dev`. Data goes to `./.data` unless you set `DATA_DIR`.

## Set up each capture channel

### Chrome extension (Chrome, Edge, Brave)

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder of this repo.
3. The options page opens. Check the **Acorn server URL** (default `http://localhost:3737`) and, if you set `ACORN_TOKEN`, enter it.
4. Open any normal web page and press **Option+Shift+A** (Alt+Shift+A on Windows/Linux). Allow the microphone the first time, then say *"save this page"* or *"did I save anything about internships?"*.
5. Change the shortcut at `chrome://extensions/shortcuts`. Browser pages (`chrome://…`, the Web Store) block extensions. On busy feeds, select the post text first.

### Telegram bot (phone capture and push reminders)

1. In Telegram, talk to **@BotFather**, send `/newbot` and copy the token.
2. Put `TELEGRAM_BOT_TOKEN=...` in `.env` and run `docker compose up -d`.
3. Open **Settings** in Acorn. It shows `/start CODE`; send that to your bot. **Only that chat can use it.**
4. Send the bot a screenshot. It replies with what it understood and the deadline. Reminders and the morning digest arrive there. It uses long polling, so you need no public URL or HTTPS.

### Android and iPhone

- **Android:** in Chrome, open Acorn → ⋮ → **Install app**. Then **Share → Acorn** from any app.
- **iPhone Shortcut:** Shortcuts → new shortcut → receive images/URLs from the Share Sheet → **Get contents of URL**: `POST http://<your-server>:3737/api/ingest`, request body *Form*, field `file` = the image (or JSON `{"url": …}`), header `x-acorn-token` if you set one. Your phone must reach the server (same Wi-Fi, or a tunnel/VPS).

### Voice input

Voice input uses your browser's speech recognition (Chrome or Edge recommended). Claude has no speech-to-text API. To keep audio on your own server, run a Whisper server that exposes an OpenAI-compatible `/v1/audio/transcriptions` and set `WHISPER_URL`. Spoken replies use your browser's speech synthesis.

## Environment variables (all optional)

Copy `.env.example` to `.env`. Every variable the app reads is listed here.

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | **Claude** reads screenshots/PDFs, extracts deadlines, phrases answers, writes the call quiz. Server-side only. The only AI key used. |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Claude model id |
| `TELEGRAM_BOT_TOKEN` | none | Phone capture, push reminders and the digest (from @BotFather) |
| `DIGEST_HOUR` | `9` | Local hour (0-23) for the morning digest |
| `ACORN_TOKEN` | none | Password-protects the web app and API (cookie via `/login`, or `x-acorn-token` / Bearer header). **Set this if you expose Acorn beyond your own machine.** |
| `WHISPER_URL`, `WHISPER_MODEL` | none, `whisper-1` | Optional self-hosted Whisper for speech-to-text |
| `ACORN_PORT` | `3737` | Host port (Docker) |
| `TZ` | `Asia/Kolkata` | Time zone for "9 am the day before" reminders |
| `DATA_DIR` | `/data` in Docker | Where memories and files are stored (set automatically by `docker-compose.yml`) |

## How it works

```
Chrome extension · Telegram · share sheet · Inbox page
            │
            ▼
  POST /api/ingest  |  /api/ask  |  /api/call
            │
  ingest: sniff file type → Claude vision/text → structured memory + reminders
            │
  JSON store + original files in DATA_DIR
            │
  scheduler (every minute) → Telegram push · morning digest · resurfacing
```

- **Stack:** Next.js 14 (App Router, standalone output), TypeScript, Tailwind. No database service: one JSON store plus files in a volume.
- **Safety by design:** uploads are checked by magic bytes (not the declared type), limited to 5 MB, de-duplicated by hash, and link fetching blocks private and localhost addresses. Only the paired Telegram chat is served.
- **Grounded answers:** a rule-based intent engine finds your saves; Claude only rephrases what was found, and skips the rephrase for exact replies.

### Project layout

| Path | What is in it |
|---|---|
| `app/` | Pages (Home, Inbox, Assistant, Call, Library, Learn, Reminders, Settings) and API routes |
| `components/` | UI components (assistant, dropzone, memory cards, nav) |
| `lib/engine.ts`, `lib/dsa.ts`, `lib/extract.ts` | Intent engine, DSA concept layer, deadline extraction |
| `lib/server/` | Claude client, ingest, scheduler, Telegram bot, digest, call agent, storage |
| `extension/` | The Chrome extension (Manifest V3) |
| `tests/` | Automated tests |
| `docs/` | Pitch deck, script, screenshots, film sources |

### API quick reference

| Endpoint | Purpose |
|---|---|
| `POST /api/ingest` | Save files (multipart `file`, repeatable) or JSON `{text, url, title}` |
| `POST /api/ask` | Ask a question; returns a grounded reply and the cards it used |
| `POST /api/call` | Call agent: `start`, `grade`, `hangup`, `schedule` |
| `GET /api/digest` | Today's reminders, upcoming deadlines and forgotten items |
| `GET /api/health` | `{ok, llm, telegram, whisper, auth}` |
| `GET /api/channels` | Telegram pairing status |

## Develop and test

```bash
npm install
npm test             # 70 checks: DSA concepts, capture/scheduler/Telegram, Hindi, call agent
npx tsc --noEmit     # type-check
```

The Telegram tests run against a local fake of the Bot API and cover pairing security, photo/PDF/text capture, duplicates, the reminder clock, stale-reminder suppression and the digest and resurfacing rules.

## Troubleshooting

- **Port 3737 is busy:** set `ACORN_PORT=3838` in `.env`, then `docker compose up -d`. Update the extension's server URL to match.
- **"Claude key not set" in the nav:** add `ANTHROPIC_API_KEY` to `.env` and run `docker compose up -d`.
- **Microphone blocked:** allow it from the lock icon in the address bar, or type instead. Voice input needs Chrome or Edge.
- **The extension says it can't run on this page:** browser pages (`chrome://…`) block extensions. Use a normal website.
- **Docker build fails with an input/output error in the build cache:** this is a local Docker disk problem, not the app. Free disk space and clear the build cache with `docker builder prune`, then build again.
- **Reminders did not arrive on Telegram:** check Settings shows the chat as paired, and that `TELEGRAM_BOT_TOKEN` is set in `.env`.

## Honest status

- **Verified by running:** `docker compose up` from a fresh clone with no keys (checked before the call agent was added; the production build passes with it, but the Docker image was not rebuilt on the latest commit); real screenshots and a PDF read with a live Claude key (title, kind, deadline, next action, reminders); the scheduler, digest and Telegram logic against a fake Bot API; the Chrome extension on a real page; the voice-agent call (quiz, grading, hang-up email, scheduling) with real Claude; page extraction on real YouTube and LinkedIn pages; 70 automated checks.
- **Not verified:** talking to the *real* Telegram servers (needs your token); the extension's hotkey and mic on every site; the Android share target and iPhone Shortcut on real phones; any real microphone input in an automated test.
- **Not built yet:** real phone-network calls and sending the follow-up email (they need a telephony provider, an email service and compliance with Indian telecom consent rules), WhatsApp (its business API needs approval, so forward to Telegram for now), reading Instagram or LinkedIn *saved lists* automatically (their terms and login walls prevent it), semantic/vector search (search is keyword plus concept based), web-push reminders, multi-user accounts.
- **Privacy:** data stays on your server. With `ANTHROPIC_API_KEY` set, the screenshots, PDFs and posts you add, and the few memories relevant to a question, are sent to Anthropic. Browser speech goes to Chrome or Edge's speech service. Single user; use `ACORN_TOKEN` if others can reach the server.

## Pitch materials

- Idea deck: [`docs/Acorn_Deck.pdf`](docs/Acorn_Deck.pdf) (editable: [`Acorn_Pitch.pptx`](docs/Acorn_Pitch.pptx))
- 3-minute video script: [`docs/PITCH_SCRIPT.md`](docs/PITCH_SCRIPT.md)
- How the pitch film was made: [`docs/film/`](docs/film/README.md)
- Built by voice with Wispr Flow (a development tool only, not part of Acorn): [`docs/WISPR_FLOW_LOG.md`](docs/WISPR_FLOW_LOG.md)
