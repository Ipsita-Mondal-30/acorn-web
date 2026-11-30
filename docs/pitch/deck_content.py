"""Single source of truth for the Acorn pitch deck. Rendered to PDF (build_pdf.py) and PPTX (build_pptx.py).
Every figure carries its source; uncertain ones are marked. Facts about the product match the code in this repo."""

THEMES = {
    "brown": dict(bg="#8f5a14", bg2="#6f430c", fg="#ffebc8", acc="#ffc257", card="#a56c1e", cardfg="#ffebc8"),
    "cream": dict(bg="#fff6de", bg2="#eaf5d6", fg="#111111", acc="#10942d", card="#ffffff", cardfg="#111111"),
    "blue":  dict(bg="#3a4a94", bg2="#2a3777", fg="#ffffff", acc="#ffe15a", card="#4b5aa5", cardfg="#ffffff"),
    "green": dict(bg="#0d7a2a", bg2="#0a5f20", fg="#ffffff", acc="#ffe15a", card="#17913a", cardfg="#ffffff"),
}

SLIDES = [
 dict(kind="cover", theme="brown", title="Acorn", sub="Say it. Acorn remembers it, reads it, and reminds you.",
      lines=["A voice-first memory and reminder companion for India", "English  ·  हिन्दी  ·  Hinglish"],
      foot="Team Strand  ·  github.com/Ipsita-Mondal-30/acorn-web", img="img/home.png"),

 dict(kind="cards", theme="cream", num="01.", label="problem", title="What we save, we forget.",
      sub="Screenshots, reels, LinkedIn posts and WhatsApp forwards pile up in a dozen places, and the deadline inside them passes.",
      cards=[("🗂️", "Scattered", "Gallery, Instagram saves, LinkedIn likes, WhatsApp chats. No single place, no search."),
             ("⏰", "Forgotten deadlines", "An internship or scholarship closes on a date buried in a screenshot. Nothing reminds you."),
             ("⌨️", "Typing is the friction", "Organising notes by hand is why nobody does it. Speaking one sentence is the low-effort path.")]),

 dict(kind="stats", theme="blue", num="02.", label="why voice", title="Voice is how India already prefers to use the internet.",
      sub="Acorn is built so that speaking is the main way in, not an add-on.",
      stats=[("~140M", "Indians use voice commands", "Kantar-IAMAI, Internet in India 2024 (ICUBE)"),
             ("~3x", "faster: speech vs typing on a phone (English)", "Stanford / UW / Baidu study, 2016"),
             ("98%", "of internet users access content in Indic languages", "Kantar-IAMAI 2024; Hindi is the top preference")],
      note="India is Wispr Flow's second-largest market (TechCrunch, May 2026). Figures are the latest we could verify; we found no 2025-26 voice share or Hindi-specific voice share."),

 dict(kind="cards", theme="brown", num="03.", label="solution", title="Capture. Understand. Remind.",
      sub="One inbox for everything you save, and an assistant that talks to you about it.",
      cards=[("🎙️", "Capture by voice or share", "Press Option+Shift+A on any page and say \"save this post\". Or send a screenshot, PDF or link to the Acorn Telegram bot, the Android share sheet or the Inbox."),
             ("👁️", "Understand", "Claude reads each screenshot or PDF into a title, kind, summary, deadline, company and one next action. It never invents text."),
             ("🔔", "Remind", "A server-side clock pushes deadline reminders and a morning digest to your phone with every browser closed, and resurfaces forgotten saves.")]),

 dict(kind="flow", theme="green", num="04.", label="voice, how we do it", title="One spoken sentence, five steps.",
      sub="The full voice loop in Acorn, from the moment you speak to the answer you hear.",
      steps=[("1", "Trigger", "Tap the mic, or press Option+Shift+A on any web page. A small overlay opens."),
             ("2", "Listen", "Browser speech recognition (English-India), live words as you talk. Optional self-hosted Whisper with domain vocabulary hints."),
             ("3", "Check", "Low confidence? Acorn asks \"Did you say…?\". The transcript is editable. A noise meter says \"speak closer\"."),
             ("4", "Think", "A rule-based intent engine handles English, Hindi and Hinglish. Claude reads files. Answers come only from what you saved."),
             ("5", "Speak back", "Acorn reads the answer aloud in a Hindi or English-India voice, and can start listening again for your reply.")]),

 dict(kind="table", theme="cream", num="05.", label="product demo", title="What you can say.",
      sub="Real commands the prototype handles today.",
      head=("You say", "Acorn does"),
      rows=[("\"Save this post\"  (LinkedIn, YouTube, Instagram, LeetCode)", "Saves the page and its details. On YouTube it keeps the timestamp."),
            ("\"Take a screenshot and save this\"", "Captures the tab, Claude reads it, and the deadline and next action are extracted."),
            ("\"Did I save any internship?\"", "Answers from your saves, names the source, or says \"I don't have that\". Never guesses."),
            ("\"Have I saved a question for this concept?\"", "Maps the concept page to your saved LeetCode / GFG questions across 14 DSA pattern families."),
            ("\"Anything due tomorrow?\"  /  \"kal kya deadline hai?\"", "Reads out deadlines and reminders. Works in English, Hindi and Hinglish."),
            ("\"Remind me\" on a saved item", "Creates a reminder that is pushed to Telegram at the right time.")]),

 dict(kind="shots", theme="green", num="06.", label="the app", title="The real app, running today.",
      sub="Screenshots from the Docker build: speak or type on Home, find everything in the Library, and see the deadline and next step Acorn extracted.",
      shots=[("img/home.png", "Home: tap the mic and speak, or type"),
             ("img/library.png", "Library: every save in one place"),
             ("img/detail.png", "Detail: deadline, next step and a one-tap reminder")]),

 dict(kind="cards4", theme="blue", num="06.", label="voice, built for India", title="Voice that holds up in real life.",
      sub="Design choices that make speaking dependable for Indian users, not just a demo.",
      cards=[("🗣️", "Hinglish-aware", "Mixed Hindi and English phrasing is matched by the intent engine, and the Whisper option is primed with names like LinkedIn, DSA and deadline."),
             ("🎧", "Noise and doubt handled", "A live audio meter warns in noisy rooms. Uncertain transcripts are confirmed before Acorn acts on them."),
             ("✋", "No guessing", "Answers are grounded in your own saves, with sources. Missing information is stated, not made up."),
             ("🔌", "Works without keys", "No key? Voice still runs on the browser's engine and Acorn says \"key not set\" for Claude features. Self-host Whisper if you want audio to stay on your server.")]),

 dict(kind="compare", theme="blue", num="", label="how we are different", title="Others store. Acorn listens and chases you.",
      sub="Typical behaviour by category. Individual products vary; this is not a product-by-product review.",
      head=("", "Notes apps", "Read-later and bookmarks", "General voice assistants", "Acorn"),
      rows=[("Voice is the main way in", "Typing (dictation optional)", "Paste or share a link", "Yes, but not tied to what you saved", "Yes, by design"),
            ("Reads screenshots into a deadline and next step", "Mostly stores the image", "Links and articles only", "No", "Yes, via Claude vision"),
            ("Reminds you without being asked", "Only if you set one by hand", "Rarely", "Only if you set one by hand", "Yes: server clock, digest, resurfacing"),
            ("Answers only from what you saved, with sources", "Search results", "Search results", "Answers from the open web", "Yes, or \"I don't have that\""),
            ("Hindi, English and Hinglish together", "Varies", "Varies", "Varies", "Built for it"),
            ("Self-hostable, runs without keys", "Rarely", "Rarely", "No", "Yes: docker compose up")],
      note="Our USP in one line: the only loop that goes from a spoken sentence to a deadline reminder on your phone."),

 dict(kind="market", theme="cream", num="07.", label="market opportunity", title="A very large market that already speaks to its phone.",
      sub="Top-down sizing from public figures. Overlaps exist, and the beachhead is deliberately narrow.",
      tiers=[("TAM", "~958M", "active internet users in India", "IAMAI-Kantar, 2025"),
             ("SAM", "~44.6M", "students in higher education", "AISHE 2022-23: 4.46 crore"),
             ("SOM", "~5.9M", "applications to NEET UG, SSC CGL and UPSC prelims in one cycle", "22.8 + 28.15 + 8.19 lakh; people may overlap")],
      side_title="Where they already save things",
      side=["WhatsApp ≈ 530M", "Instagram ≈ 480-517M", "YouTube ≈ 500M", "LinkedIn ≈ 170-200M"],
      side_note="Platform counts come from secondary sources and are indicative. Smartphone-user and Telegram counts could not be verified, so we do not quote them."),

 dict(kind="cards4", theme="green", num="08.", label="beyond a reminder app", title="Acorn comes after you.",
      sub="What makes it more than a notes app with a microphone.",
      cards=[("⏱️", "Server-side clock", "Reminders are pushed to Telegram on time with every browser closed. Within 2 days of a deadline you get an immediate heads-up."),
             ("☀️", "Morning digest", "Deadlines closing in, today's reminders, and up to two forgotten items, at the hour you choose."),
             ("🔁", "Resurfacing", "Saved a week ago and never opened? Acorn brings it back once, so it stops being dead weight."),
             ("🧠", "Concept linking", "On a DSA concept page, ask \"have I saved a question for this?\" and Acorn finds the practice problems you already hold.")]),

 dict(kind="table", theme="brown", num="09.", label="dependencies, cost and risk", title="Dependencies, cost and risk.",
      sub="All keys are optional: the app starts with none and says \"key not set\". Prices checked 30 Nov 2026.",
      head=("Dependency", "Cost / availability", "Risk and our mitigation"),
      rows=[("Anthropic Claude API (reads screenshots and PDFs, phrases answers)", "Sonnet 5.5: $2 / $10 per million tokens in / out. About $0.009 per screenshot read (our estimate).", "Spend caps and rate limits return 429s. Mitigation: friendly errors, the file is still stored, per-user quotas planned."),
            ("Browser speech recognition (default voice input)", "Free. In Chrome it is server-based, so audio goes to Google. Support varies by browser.", "Unsupported browsers fall back to typing. Optional self-hosted Whisper keeps audio on your server."),
            ("Whisper, self-hosted (optional)", "MIT licence. Small model ≈ 1.5 GB RAM on CPU. No per-minute fee.", "Hindi accuracy is uneven in public benchmarks (WER roughly 33-51% for large-v3). Treat as an option, not the default."),
            ("Telegram Bot API (phone capture + push)", "Free. About 1 message/s per chat. 20 MB download limit.", "Needs Telegram. Long polling, so no public URL needed."),
            ("Hosting", "Docker Compose on a small VPS, our estimate ₹600-650 per month.", "Data lives in one volume. No database service to run.")]),

 dict(kind="cards", theme="blue", num="10.", label="business model", title="Free to self-host. Paid when you want it hosted.",
      sub="Proposed model. Prices will be set after pilots, not guessed now.",
      cards=[("🐳", "Open core", "The full app, self-hosted with docker compose up. Builds trust, a community, and a place for students to start."),
             ("☁️", "Hosted Acorn", "For people who do not want to run Docker. A heavy user costs us about $5.40 a month in Claude calls at 20 screenshots a day, so plans will cap reads."),
             ("🏫", "Campus and coaching", "Institute-wide deployments for placement cells and exam coaching, with shared opportunity feeds and deadline alerts.")]),

 dict(kind="cards", theme="cream", num="11.", label="go-to-market", title="Start where the pain is sharpest and sharing is free.",
      sub="A phased plan, each phase gated on the one before.",
      cards=[("1", "Phase 1: validate", "Pilots with students and placement groups. The Telegram bot is a zero-install start: forward a screenshot, get a reminder."),
             ("2", "Phase 2: grow", "Campus ambassadors, DSA and placement communities on Telegram, WhatsApp and Discord. Short demo videos: \"forward a screenshot, never miss the deadline\"."),
             ("3", "Phase 3: monetise", "Hosted plan, institute deployments, and deeper voice: Telegram voice notes and fully on-device recognition.")]),

 dict(kind="flow", theme="green", num="", label="voice agent: works in the browser, phone calls planned", title="Acorn calls you. A voice agent that quizzes you.",
      sub="Working prototype in the browser today: Acorn rings you, quizzes you by voice on what you saved, and follows up if you hang up. Next: your real phone.",
      steps=[("1", "You opt in", "Pick a time and a number. You say yes to calls, and can stop them any time."),
             ("2", "Acorn calls", "\"Hi, you saved notes on DFS and BFS. Ready for a quick quiz?\" Questions are written only from your saved notes."),
             ("3", "Quiz by voice", "It asks, you answer out loud in English, Hindi or Hinglish. It checks your answer against your saved notes and explains gaps."),
             ("4", "Call dropped?", "If you cut the call, Acorn stops and prepares a follow-up email. It does not keep calling."),
             ("5", "Email follow-up", "\"Want to schedule a call for later?\" One tap books a real reminder. Today the email is a preview; sending it is next.")],
      note="Built: the call logic, quiz, grading and scheduling (/call). Not built: real phone-network calls and sending the email. Those need a telephony provider, an email service and compliance with Indian telecom and consent rules, still to be researched and priced."),

 dict(kind="traction", theme="brown", num="12.", label="traction and roadmap", title="The core product is live. Next we validate.",
      sub="A working prototype today. We list what is built and what is not.",
      cols=[("Built and tested", ["Voice loop: mic and hotkey, spoken replies, Hindi (Devanagari) and Hinglish", "Capture: Chrome extension, Telegram bot, share sheet, Inbox", "Claude vision for screenshots and PDFs, duplicate detection", "Server clock, morning digest, resurfacing", "Voice-agent call prototype: spoken quiz from your notes, hang-up email", "55 automated checks pass; docker compose up works with no keys"]),
            ("Next 6 months", ["Pilot with student and placement groups", "Calling agent on real phones, plus sending the follow-up email", "Telegram voice notes (via Whisper)", "Per-user quotas and a hosted plan"]),
            ("Not built yet", ["Phone-network calls and email sending", "Direct WhatsApp integration", "Auto-import of saved lists, semantic search, multi-user"])],
      note="Built by voice too: the product brief and every change request were dictated with Wispr Flow."),

 dict(kind="closing", theme="brown", title="Thank you", sub="Let's build the memory layer for how India saves things.",
      people=[("Avi Srivastava", "Co-Founder"), ("Ipsita Mondal", "Co-Founder")],
      foot="github.com/Ipsita-Mondal-30/acorn-web   ·   docker compose up   ·   Team Strand"),
]

# number the sections in order (cover and closing have none)
_n = 0
for _s in SLIDES:
    if _s["kind"] in ("cover", "closing"): continue
    _n += 1; _s["num"] = f"{_n:02d}."
