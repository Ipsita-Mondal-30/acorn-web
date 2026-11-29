# How I used Wispr Flow to build Acorn

Wispr Flow is a **development tool** here, not part of Acorn's runtime. Acorn's own voice input uses the browser's speech recognition (optionally a self-hosted Whisper).

## Submission note (draft: edit anything that isn't true for you)

I built Acorn almost entirely by talking. With Wispr Flow I dictated the product brief and every change request to the coding assistant: the voice-first memory companion for India, the "press a shortcut on any page and say *save this post*" flow, deadline reminders ("deadline in 2 days"), and the Moondu-style UI direction. Speaking was much faster than typing long specs, and it let me describe things the way I'd say them out loud, for example "I'm doing a DSA question, I tap the key and ask: did I save something for this?". I also used it to dictate the Hinglish test phrases (like "mujhe kal ke interview ke liye system design revise karna hai") and the README and submission wording. Wispr Flow cleaned up the filler words so the assistant could act on the requests directly.

## Log

| Date | What I dictated | Where it went |
|------|-----------------|---------------|
| 2026-11-27 | Product brief, prototype spec, build requirements | Prompts to the coding assistant |
| 2026-11-27 | Direction change: real product, browser shortcut on any page, deadline reminders | Prompts to the coding assistant |
| 2026-11-28 | Switch to Claude API key only, repo/commit rules | Prompts to the coding assistant |
| _add yours_ | Hinglish test phrases, README/submission edits | _fill in_ |

> Only keep rows that are true. The assistant can't see your dictation, so correct this to match what you actually did.
