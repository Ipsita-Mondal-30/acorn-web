# How I used Wispr Flow to build Acorn

Wispr Flow is a **development tool** here, not part of Acorn's runtime. Acorn's own voice input uses the browser's speech recognition (optionally a self-hosted Whisper).

## Submission note

I built Acorn by talking, not typing. I dictated every instruction to my coding assistant with Wispr Flow: the original product brief, each change of direction, every bug report, and the test requests. Speaking let me describe the product the way I would explain it to a friend, and Wispr Flow turned that into clean text I could send straight away.

The way I work with Acorn is the way I built it. I would press the shortcut on a page, say what I wanted, and look at the result. I did the same while building: I dictated what I saw going wrong, for example "I pressed Option+Shift+A and asked Acorn to take a screenshot and save this, but it didn't save it", and the assistant fixed the screenshot path. Because dictation is quick, I could report a problem the moment I saw it on a real LinkedIn or YouTube page, without stopping to write it up.

Wispr Flow also shaped the product. After I kept dictating things like "have I saved any question related to this concept so I can apply it", I realised the most useful thing to build was asking out loud about what I had saved. That became the DSA concept linking and the grounded question answering. The larger product idea also came from a dictated brief: my screenshots, reels, LinkedIn posts and WhatsApp forwards are scattered and I forget them, so Acorn should collect them in one inbox and remind me.

Some of my dictated messages were long and rambling, with filler words and mid-sentence changes. Wispr Flow cleaned those up, so the assistant could act on them. It also handled my mix of English and Hindi phrasing, which matters because Acorn is built for English, Hindi and Hinglish users.

## Log

All entries are from the build conversation with the coding assistant. Dates are 2026.

| Date | What I dictated | Where it went |
|------|-----------------|---------------|
| 27 Nov | The product brief: a voice-first memory companion for India, and the requirements for the prototype | Prompt to the coding assistant |
| 27 Nov | A change of direction to a real product (no demo data): a browser shortcut that works on any page, plus deadline reminders | Prompt to the coding assistant |
| 28 Nov | Use only the Claude API key (no OpenAI), and keep Claude out of commits and contributor lists | Prompt to the coding assistant |
| 29 Nov | Questions about how to activate Acorn (which keys to press), how reminders reach me, and where voice is used | Prompt to the coding assistant |
| 29 Nov | Bug report: the Option+Shift+A "take a screenshot and save this" request did nothing and nothing was saved | Prompt to the coding assistant (led to the screenshot capture fix) |
| 29 Nov | Asked for testing on real sites: LinkedIn, YouTube and other platforms in my own browser | Prompt to the coding assistant |
| 29 Nov | Saving a DSA concept from LinkedIn, then asking Acorn whether I had saved a related question to apply it; asked for edge cases and for Acorn to be more than a normal reminder app | Prompt to the coding assistant (led to the concept linking) |
| 29 Nov | The full product vision: gallery screenshots, social media saves and WhatsApp forwards collected in one place, with server-side reminders and no made-up data | Prompt to the coding assistant (led to the Inbox, Telegram bot and scheduler) |
| 30 Nov | "Test everything and all the edge cases", then a push to GitHub and a check against the Round 2 requirements | Prompt to the coding assistant |
