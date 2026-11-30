# Acorn: 3-minute pitch video script

Format: YouTube (public or unlisted), 3:00 maximum. About 440 spoken words including your five demo phrases. That is roughly 3:00 at a brisk pace, which is too tight, so cut the demo narration and the how-it-works beat before recording. Say the future-scope line only if it still fits. Hard limit: 3:00. Read it aloud once with a timer before recording.

**Tone:** a founder who thinks like a Harvard-trained operator and a builder: story first, then the problem with numbers, then proof by demo, then how it works, then the ask. Calm, confident, a little funny.

**Rule:** say only what the app really does. Priya below is an illustrative composite character, not a real person, so say "imagine" or "meet Priya, a composite of students we know". Do not claim real users or traction.

---

## 0:00–0:20 The hook (story, face or title card)

> **[On screen: a phone gallery with 400 screenshots, a calendar showing 9 December crossed out]**
>
> "11:47 at night. Priya, a third-year student in Lucknow, screenshots a Google internship post. 'I'll apply tomorrow.'
>
> Tomorrow never comes. Twelve days later the deadline passes, and the screenshot is buried between a meme and a WhatsApp forward.
>
> Priya didn't lack talent. She lacked a memory, and fixing it meant *typing*. So she never did."

*Delivery note: slow on "Tomorrow never comes". Pause one beat after "a memory".*

## 0:20–0:45 The problem, with scale

> **[On screen: slide 2, then the market slide numbers appear one by one]**
>
> "This is not just Priya. India has about 958 million internet users, 44 million in higher education, and roughly six million applications to just three exams in one cycle.
>
> Everything they save is scattered across gallery, Instagram, LinkedIn and WhatsApp, with deadlines buried inside. A missed deadline is a lost internship, a lost year."

*Source tags are on the market slide (IAMAI-Kantar 2025, AISHE 2022-23). Say "roughly" and "about".*

## 0:45–1:05 Why voice

> **[On screen: slide 3, the three big numbers]**
>
> "Why isn't this solved? Every notes app makes you type, tag and organise. Nobody does.
>
> But India already talks to its phone. About 140 million Indians use voice commands, speech is about three times faster than typing, and almost everyone goes online in an Indian language.
>
> So: what if the only thing Priya had to do was say it?"

## 1:05–2:05 The live demo (all by voice)

Record this as one continuous screen capture with your voice audible. Do each step once, no cuts, so judges can see it is real.

> **[Step 1: LinkedIn job page, press Option+Shift+A]**
> *You say:* "Save this post."
> *Narrate:* "One hotkey, any page. Acorn pulls out the company, the deadline and the next action."
>
> **[Step 2: Take a screenshot request, same overlay]**
> *You say:* "Take a screenshot and save this."
> *Narrate:* "Or a screenshot. Claude reads it, and never makes anything up."
>
> **[Step 3: Home page, tap the mic]**
> *You say:* "Did I save any internship?"
> *Narrate:* "It answers out loud, only from what I saved. Ask about something I didn't, and it says so. It won't guess."
>
> **[Step 4: Hinglish]**
> *You say:* "Kal kya deadline hai?"
> *Narrate:* "Hinglish too, because that is how we talk."
>
> **[Step 5: LeetCode concept page]**
> *You say:* "Have I saved any question for this concept?"
> *Narrate:* "And it links this concept to questions I already saved."

*If a step misfires on camera, keep going. Re-record that step only, and cut it in. Never show a result you did not get live.*

## 2:05–2:30 How the voice actually works (the technical beat)

> **[On screen: slide 5, the five steps]**
>
> "Voice that fails is worse than no voice, so: a tap or hotkey; browser speech recognition, or self-hosted Whisper to keep audio on your server; a check, so if Acorn isn't sure it asks 'Did you say…?' and you can edit; an engine for English, Hindi and Hinglish that answers only from your saves; and it speaks back."

## 2:30–2:50 Reminders: it comes after you

> **[On screen: Telegram message arriving on a phone, or the Today panel on the Home page]**
>
> "And Acorn comes after *you*: a server-side clock pushes reminders to your phone on Telegram, even with every browser closed, plus a morning digest."
>
> **[On screen: page 9 of the deck, "Others store. Acorn listens and chases you."]**
>
> "That is the difference. Notes apps store. Voice assistants answer from the open web. Acorn closes the loop: you speak, it reads the screenshot and finds the deadline, and then it chases you. And it only answers from what you actually saved."

*Only show the Telegram push if you have set a real bot token and tested it. If not, show the Today panel and say "reminders are pushed to your phone through a Telegram bot".*

## 2:50–3:00 The close

> **[On screen: the GitHub URL and the Acorn logo]**
>
> **[On screen: page 15 of the deck, "Acorn calls you", labelled future scope]**
>
> "And Acorn already *calls* you, in the browser: 'You saved notes on DFS and BFS. Ready for a quick quiz?' If you hang up, it prepares an email: 'Want to schedule a call later?' Next, it rings your real phone.
>
> Priya never misses a deadline again, because she never has to type to remember. Acorn: say it once. We remember it. It runs with one command: docker compose up."

---

## One-line answers for Q&A

- **Why is voice central, not decoration?** The core problem is that capture takes effort. Voice is the lowest-effort input, and it is how our users already prefer to interact. Without voice, the product reverts to the typing chore that causes the problem.
- **Why does this matter for India?** Mixed Hindi-English speech, a mobile-first population, and high-stakes deadlines (exams, scholarships, internships) make a hands-free, multilingual memory unusually valuable.
- **How is it different? (USP)** Notes apps store what you type. Read-later apps store links. Voice assistants answer from the open web. Acorn is the one loop that goes from a spoken sentence, to reading a screenshot into a deadline and next step, to a reminder pushed to your phone, with answers only from what you saved. Category-level comparison; individual products vary.
- **What is the moat?** The loop, not any one feature: capture by voice anywhere, reading with deadlines extracted, and a clock that pushes you. Plus grounded answers that never guess, which builds trust.
- **What are the risks?** Browser speech recognition varies by browser and sends audio to Google in Chrome (mitigation: optional self-hosted Whisper). Claude API cost and rate limits (mitigation: quotas, friendly fallbacks). Both are on the dependencies slide.
- **What about the calling agent?** A working prototype runs in the browser (`/call`): it writes questions only from your saved notes, asks them by voice, grades spoken answers, and on hang-up prepares a follow-up email where one tap books a real reminder. Real phone-network calls and sending the email are future scope. On a phone, Acorn would ring you to remind or quiz you on a concept you saved (for example BFS and DFS). That needs a telephony provider, speech-to-text and text-to-speech for calls, email, and compliance with Indian telecom and consent rules, all still to be researched and priced.
- **What is honestly not built yet?** The calling agent, direct WhatsApp integration, auto-import of Instagram or LinkedIn saved lists, semantic search, multi-user accounts, Telegram voice notes.

## Recording checklist

1. **Before you record:** `docker compose up`, set `ANTHROPIC_API_KEY` in `.env`, install the Chrome extension, and allow the microphone.
2. **Rehearse the five demo phrases** until each works twice in a row. Have a LinkedIn job page, a LeetCode problem page and a saved internship ready.
3. **Quiet room, mic close.** The demo is judged by whether your voice is understood.
4. **Keep it under 3:00.** Upload to YouTube as public or unlisted (Vimeo and Google Drive links are rejected).
5. **Delete test data afterwards** if you do not want it in later demos.
