"""Builds docs/Acorn_Deck.pdf (text-based, 16:9). Run: python docs/make_deck.py (needs reportlab)."""
from reportlab.lib.pagesizes import landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth

W, H = 960, 540
BG, FG, ACC, MUTE = HexColor("#14110f"), HexColor("#f5efe6"), HexColor("#ffb703"), HexColor("#b8afa3")

SLIDES = [
 ("Acorn", "One inbox for everything you save. It reads it, and reminds you.", [
   "Voice-first memory + reminder companion for India (English / Hindi / Hinglish).",
   "Press a key on any page, say \"save this\", or send a screenshot to a Telegram bot.",
   "Acorn extracts the deadline and next step, then pushes reminders to your phone.",
   "Repo: github.com/Ipsita-Mondal-30/acorn-web   |   docker compose up",
 ]),
 ("The problem", "What we save, we forget.", [
   "Students and early-career people screenshot slides, save Instagram reels, like LinkedIn jobs, and get WhatsApp forwards.",
   "It ends up scattered across the gallery, social 'saved' tabs and chats. No single place, no search, no follow-up.",
   "Deadlines (applications, scholarships, exams, events) are missed because nothing reminds you.",
   "Saved DSA questions and concepts are never revisited when you are practising that topic.",
   "Typing to organise it is the reason people never do it. Speaking is the low-effort path.",
 ]),
 ("The solution", "Capture anywhere, understand it, remind proactively.", [
   "Capture: Chrome extension (Option+Shift+A), Telegram bot (photo / PDF / link / text), Android share sheet (PWA), iOS Shortcut, drag-drop Inbox.",
   "Understand: Claude vision reads screenshots and PDFs into title, kind, summary, deadline, company and one next action.",
   "Remind: a server-side clock pushes due reminders to Telegram with every browser closed, plus a morning digest.",
   "Resurface: items saved 7+ days ago and never opened come back, once each.",
   "Recall by asking: answers come only from what you saved, with the source, or 'I don't have that'. No guessing.",
 ]),
 ("Voice-first: how speaking is the main way in", "", [
   "Hotkey, then speak: 'save this post', 'did I save a question for this concept?', 'anything due tomorrow?'.",
   "Hindi and Hinglish phrasing is understood, e.g. 'kal kya deadline hai?'.",
   "Speech-to-text: browser speech recognition by default; optional self-hosted Whisper via WHISPER_URL (no paid key).",
   "Answers are spoken back. Typing is a fallback, not the main path.",
   "Development of Acorn itself was done by dictation with Wispr Flow (see docs/WISPR_FLOW_LOG.md).",
 ]),
 ("Concept linking for DSA learners", "A differentiator over a plain reminder app.", [
   "On a concept page (e.g. binary search, sliding window) ask: 'have I saved any question for this concept?'.",
   "14 pattern families map your saved LeetCode / GFG questions to the concept, with a hint on how to apply it.",
   "When you save a page, Acorn tells you if you already hold practice questions for it.",
   "Rule-based and grounded in your own saves, with 21 automated checks.",
 ]),
 ("Addressable market", "Figures are approximate public estimates; verify before relying on them.", [
   "India has roughly 4+ crore (about 43 million) students enrolled in higher education (AISHE).",
   "Hundreds of millions of Indians use smartphones and WhatsApp / Instagram / YouTube daily; Telegram has a large Indian user base.",
   "Beachhead: college students and job / scholarship / exam aspirants, who save the most deadline-driven content.",
   "Adjacent: working professionals saving jobs and learning material; creators and freelancers tracking opportunities.",
   "Pain is pressing for this group: a missed deadline is a lost internship or scholarship.",
 ]),
 ("Go-to-market", "Start where the pain is sharpest and sharing is free.", [
   "Campus ambassadors and placement / coding communities (DSA, GDSC-style groups) on Telegram, WhatsApp and Discord.",
   "The Telegram bot is the zero-install entry: forward a screenshot, get a reminder. It spreads by word of mouth.",
   "Chrome extension for the power users on LinkedIn / LeetCode / YouTube.",
   "Short demo videos on Instagram and YouTube showing 'forward a screenshot, never miss the deadline'.",
   "Free self-hosted core; later a hosted plan for people who do not want to run Docker.",
 ]),
 ("Third-party dependencies, cost and availability risk", "", [
   "Anthropic Claude API (vision and phrasing): the only paid dependency. Pay per use; cost scales with images read. Risk: outage or rate limits. Mitigation: files are still stored, and the app says plainly it could not read them. Errors are mapped to friendly messages.",
   "Telegram Bot API: free; long polling, so no public URL is needed. Risk: bot token required; users must have Telegram.",
   "Browser speech recognition: free in Chrome; availability and accuracy vary by browser. Mitigation: optional self-hosted Whisper.",
   "Docker / Next.js / Node: open source. No database service; data lives in a local volume.",
   "All keys are optional: the app starts with none and shows 'key not set' for features that need one.",
 ]),
 ("What is built and tested", "A working prototype, honestly scoped.", [
   "Next.js app in Docker Compose; starts with no .env. Pages: Home, Inbox, Library, Settings.",
   "Ingest pipeline: file type checks by magic bytes, 5 MB limit, duplicate detection, link fetching with an SSRF guard.",
   "Scheduler and digest, Telegram pairing (only the paired chat is served), optional ACORN_TOKEN auth.",
   "55 automated checks pass; live runs with real screenshots, a Hinglish post, a PDF, blank and corrupt files, and a prompt-injection image.",
   "Not yet: direct WhatsApp, auto-importing Instagram / LinkedIn saved lists, semantic search, multi-user.",
 ]),
 ("Run it", "", [
   "git clone https://github.com/Ipsita-Mondal-30/acorn-web && cd acorn-web",
   "docker compose up --build        then open http://localhost:3737",
   "Optional: copy .env.example to .env and set ANTHROPIC_API_KEY, TELEGRAM_BOT_TOKEN, DIGEST_HOUR, ACORN_TOKEN.",
   "Every environment variable is listed in the README and .env.example.",
 ]),
]

def wrap(text, font, size, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if stringWidth(t, font, size) <= width:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

c = canvas.Canvas("docs/Acorn_Deck.pdf", pagesize=(W, H))
c.setTitle("Acorn - idea deck"); c.setAuthor("Team Strand")
for i, (title, sub, bullets) in enumerate(SLIDES, 1):
    c.setFillColor(BG); c.rect(0, 0, W, H, fill=1, stroke=0)
    c.setFillColor(ACC); c.rect(0, H - 8, W, 8, fill=1, stroke=0)
    c.setFillColor(FG); c.setFont("Helvetica-Bold", 38 if i > 1 else 64)
    y = H - (90 if i > 1 else 150)
    c.drawString(48, y, title)
    if sub:
        c.setFillColor(ACC); c.setFont("Helvetica", 20); y -= 36
        for ln in wrap(sub, "Helvetica", 20, W - 96):
            c.drawString(48, y, ln); y -= 26
        y -= 6
    else:
        y -= 20
    c.setFillColor(FG); c.setFont("Helvetica", 17)
    y -= 10
    for b in bullets:
        lines = wrap(b, "Helvetica", 17, W - 130)
        c.setFillColor(ACC); c.circle(56, y + 5, 3.5, fill=1, stroke=0)
        c.setFillColor(FG)
        for ln in lines:
            c.drawString(72, y, ln); y -= 23
        y -= 9
    print(i, "bottom y =", round(y)); assert y > 40, "overflow"
    c.setFillColor(MUTE); c.setFont("Helvetica", 11)
    c.drawString(48, 22, "Acorn  |  Team Strand")
    c.drawRightString(W - 48, 22, f"{i} / {len(SLIDES)}")
    c.showPage()
c.save()
print("ok", len(SLIDES), "pages")
