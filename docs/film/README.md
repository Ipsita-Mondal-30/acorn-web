# Pitch film sources

The 3-minute pitch film is built with [HyperFrames](https://www.npmjs.com/package/hyperframes) (HTML + GSAP to MP4) and FFmpeg.

Pipeline (the scripts use `/tmp` paths and a local dev server on port 3199, so treat them as a record of how the film was made, not a turnkey tool):

1. `site/`: a sample tutorial page (`bfs.html`, served on port 8099) and a sample job-post image source (`post.html`).
2. `record_ext.mjs`: loads the **real Acorn Chrome extension** into headless Chrome, opens the sample page, and records the overlay opening, listening and saving. The hotkey is triggered through the same `toggle()` function the Option+Shift+A command calls (headless Chrome cannot press OS-level shortcuts); a keycap graphic shows what the user presses.
3. `record.mjs`: drives the **real web app** (Inbox screenshot upload, voice questions in English and Hindi, and the `/call` voice-agent quiz). API responses from Claude are cached on a first pass and replayed so video and audio line up.
4. `gen_audio.py`, `prep2.py`: synthetic voices (macOS `say`: Samantha for Acorn, Karen for the student, Lekha for Hindi, Rishi for Hinglish, Daniel for the narrator), per-clip audio, and the cut demo segments at natural speed.
5. `build_film.py` + `film.template.html`: narration, scene timing computed from the measured audio, on-screen captions, the HyperFrames composition and the audio mix (speech bus, ducked music, sound effects).

What is simulated in the recording: speech recognition and speech synthesis (stubbed so timing is exact) and the hotkey keypress. What is real: the app, the extension, the Claude answers, the saved data, and the reminder that gets booked. The MP4 itself is not committed.
