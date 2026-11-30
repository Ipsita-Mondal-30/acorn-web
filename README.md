# 🌰 Acorn — one inbox for everything you save, and it reminds you

You screenshot a slide. You save an Instagram reel. You like a LinkedIn job post. You forward something on WhatsApp.
Then it's scattered across your gallery, your socials and your chats — and you forget it, even when it has a deadline.

**Acorn collects all of it into one place, reads it, pulls out the deadline and the next step, and then comes after *you*:** deadline reminders and a morning digest pushed to your phone, plus "you saved this 2 weeks ago and never looked again".

## How things get in
| Where you are | How you capture | Needs |
|---|---|---|
| **Phone gallery / WhatsApp / anywhere** | Send or forward the screenshot, photo, PDF, link or text to your **Acorn Telegram bot** | `TELEGRAM_BOT_TOKEN` |
| **Android** | Install Acorn as an app (Chrome → ⋮ → *Install*) → **Share → Acorn** from any app | — |
| **iPhone** | An iOS Shortcut that POSTs to `/api/ingest` (see below) | — |
| **Desktop web** | **Inbox** page: drag-drop or paste (⌘V) many screenshots/PDFs at once, or paste a link/text | — |
| **Any website** | Chrome extension: press **Option+Shift+A**, say *"save this post"*. Works on LinkedIn, YouTube (saves the timestamp), Instagram, LeetCode… | extension |

Reading screenshots and PDFs uses **Claude** (vision) → title, kind (job / scholarship / event / concept / question…), summary, deadline, company, and a single next action. Without an API key the file is still stored, but Acorn says plainly that it couldn't read it — it never makes up text.

## How it brings things back
- **Server-side clock** (works with every browser closed): pushes each reminder to Telegram on time. A deadline ≤ 2 days away gets an immediate heads-up, plus 9 am the day before and the day of.
- **Morning digest** at `DIGEST_HOUR`: deadlines closing in (next 3 days), today's reminders, and up to two **forgotten** items — saved 7+ days ago, never revisited — each shown once.
- **Ask in plain language** (typed, voice, or Telegram): *"anything due tomorrow?"*, *"did I save a question on binary search?"*, *"internship I saw last week"*. Answers come only from what you saved, with the source — or "I don't have that", never a guess.
- **DSA concept linking**: on a concept page ask *"have I saved any question for this concept?"* — Acorn maps it to your saved LeetCode/GFG questions (14 pattern families), and tells you when you save a page that you already have practice questions for it.
- **Voice-agent call (prototype, `/call`)**: Acorn "phones" you in the browser, picks something you saved (say, BFS and DFS), writes 3 questions **only from those notes**, asks them out loud, listens, and grades your spoken answers. Hang up early and it prepares a follow-up email ("want to schedule a call later?"); one tap books a real Acorn reminder. Needs `ANTHROPIC_API_KEY`. **Not built yet:** real phone-network calls and actually sending the email (they need a telephony provider, an email service and compliance with Indian telecom consent rules).
- Desktop notifications from the extension and the web app, a Today panel on the home page, and a Library with the original screenshot next to the extracted facts.

## Run (no extra steps)
```bash
docker compose up --build
```
Open **http://localhost:3737**. Data (memories + original files) lives in the `acorn-data` Docker volume. Everything below is optional; with no keys it still runs and stores/searches/reminds, it just can't read images.

### Turn on the phone side (2 minutes)
1. In Telegram, talk to **@BotFather** → `/newbot` → copy the token.
2. Put `TELEGRAM_BOT_TOKEN=...` in `.env`, run `docker compose up -d`.
3. Open **Settings** in Acorn: it shows `/start CODE`. Send that to your bot. Only that chat can use it.
4. Send it a screenshot. You'll get back what it understood and the deadline. Reminders and the digest arrive there. (Long polling — no public URL or HTTPS needed.)

### Install the browser extension (Chrome / Edge / Brave)
`chrome://extensions` → **Developer mode** → **Load unpacked** → select `extension/`. Press **Option+Shift+A** (Alt+Shift+A on Windows/Linux) on any site; allow the mic on first use. Change the key at `chrome://extensions/shortcuts`. On busy feeds, select the post text first. If you set `ACORN_TOKEN`, enter it in the extension's options.

### iPhone Shortcut
Shortcuts → new shortcut → **Receive** images/URLs from the Share Sheet → **Get contents of URL**: `POST http://<your-server>:3737/api/ingest`, request body *Form*, field `file` = the image (or JSON `{"url": …}`), header `x-acorn-token` if you set one. Your phone must reach the server (same Wi-Fi, or a tunnel/VPS).

## Environment variables (all optional)
| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | **Claude**: reads screenshots/PDFs, extracts deadlines, phrases answers. Server-side only. The only AI key used — no OpenAI. |
| `ANTHROPIC_MODEL` | default `claude-sonnet-5-5` |
| `TELEGRAM_BOT_TOKEN` | phone capture + push reminders + digest (from @BotFather) |
| `DIGEST_HOUR` | morning digest hour, default `9` |
| `ACORN_TOKEN` | password-protects the web app and API (cookie via `/login`, or `x-acorn-token` header). **Set this if you expose Acorn beyond your own machine.** |
| `WHISPER_URL` / `WHISPER_MODEL` | optional self-hosted Whisper (OpenAI-compatible `/v1/audio/transcriptions`, no key). Default speech-to-text is the browser's. |
| `ACORN_PORT` / `TZ` | host port (3737) / time zone for "9 am" reminders (Asia/Kolkata) |

Claude has no speech-to-text API, so voice input uses your browser's speech engine (or your own Whisper).

## Develop / test
```bash
npm install && npm run dev      # http://localhost:3100
npm test                        # DSA concept tests + capture/scheduler/Telegram tests
```
The Telegram tests run against a local fake of the Bot API (real Telegram isn't reachable from CI), and cover pairing security, photo/PDF/text capture, duplicates, the reminder clock, stale-reminder suppression and the digest/resurfacing rules.

## Architecture
`Telegram / Share sheet / Inbox page / extension` → `POST /api/ingest | /api/ask` → **ingest** (Claude vision/text → structured memory + reminders) → JSON store + files in `/data` → **scheduler** (`instrumentation.ts`, every minute) → Telegram push, digest, resurfacing. Engine: `lib/engine.ts`, concepts `lib/dsa.ts`, deadlines `lib/extract.ts`, ingest `lib/server/ingest.ts`, bot `lib/server/telegram.ts`.

## Honest status
- **Verified by running:** Docker build/start; uploading a real screenshot through `/api/ingest` with a live Claude key (title, kind, deadline, next action, reminders extracted correctly; same file again → detected as duplicate); the scheduler/digest/Telegram logic against a fake Bot API (28 + 21 automated checks); page extraction on real YouTube and LinkedIn pages.
- **NOT verified:** talking to the *real* Telegram servers (needs your token); the Chrome extension's hotkey/overlay/mic on every site; the Android share target and iOS Shortcut on real phones; any real voice input. Expect small fixes on first run.
- **Not built yet:** WhatsApp (its business API needs approval — forward to Telegram for now), reading Instagram/LinkedIn *saved* lists automatically (their terms and login walls prevent it; capture is per item), semantic/vector search (search is keyword + concept based), email/web-push reminders, multi-user accounts.
- **Privacy:** data stays on your server. Screenshots/PDFs/posts you add, and the few memories relevant to a question, are sent to Anthropic when `ANTHROPIC_API_KEY` is set. Browser speech goes to Chrome/Edge's speech service. Single user; use `ACORN_TOKEN` if reachable by others.

## Wispr Flow
A development tool only; see `docs/WISPR_FLOW_LOG.md`.
