# Pitch film sources

The 3-minute pitch film is built with [HyperFrames](https://www.npmjs.com/package/hyperframes) (HTML + GSAP to MP4) and FFmpeg.

- `index.html`: the HyperFrames composition (story, stats, demo windows, comparison, future scope, close).
- `record.mjs`: drives the **real Acorn app** in headless Chrome (puppeteer-core) and records the demo clips. Speech recognition and synthesis are stubbed so timing is exact; the app's own logic and the Claude answers are real (responses are cached from a first pass and replayed).
- `prep.py`, `narr.py`: cut and speed-fit the clips, build the audio (macOS `say` voices: Rishi for Acorn, Samantha for the student, Lekha for Hindi, Daniel for the narrator) and sound effects.

Voices in the film are synthetic. The scripts use `/tmp` paths and a local dev server on port 3199; treat them as a record of how the film was made, not a turnkey tool. The MP4 itself is not committed.
