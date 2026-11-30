"""Builds the Acorn pitch film: narration audio, scene timing, HyperFrames composition, audio mix. Usage: python build_film.py"""
import json, subprocess, re, os, shutil
B = "/tmp/film/build"; PROJ = "/tmp/hf/proj/acorn-film"; R = lambda *a: subprocess.run(a, check=True)
length = lambda p: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode())
info = json.load(open(f"{B}/info.json"))

# ------------------------------------------------------------ narration (Daniel, slow and clear)
NARR = {
 "n1": "Meet Priya, a computer-science student. At eleven forty-seven one night, she screenshots a Google internship. I'll apply tomorrow. But tomorrow never comes. Twelve days later, the deadline is gone, and the screenshot is lost among four hundred others. She lacked a memory.",
 "n2": "She is not alone. Forty-four million Indians are in college, and almost no one types notes to stay organised. But a hundred and forty million already use voice.",
 "n3": "So we built Acorn, a voice-first memory. Capture by speaking, or send a screenshot. Acorn reads it, finds the deadline, reminds you, and even calls you.",
 "n4a": "On any page, press Option Shift A.",
 "n4b": "One shortcut. Any web page.",
 "n5": "A screenshot works too. Claude reads the deadline and the next step. Then just ask, out loud, in English or Hindi.",
 "n6": "And Acorn doesn't wait for you. It calls.",
 "n7": "Priya hangs up. Acorn prepares one email: want to schedule a call later? One tap, and it books a reminder.",
 "n8": "Notes apps store. Voice assistants answer from the open web. Acorn closes the loop: you speak, it reads the deadline, then it chases you.",
 "n9": "Next, Acorn rings your real phone and emails you to reschedule. The call already works in the browser. Phone and email delivery are what we build next.",
 "n10": "Acorn. Say it once. We'll remember it.",
}
ND = {}
for k, t in NARR.items():
    R("say", "-v", "Daniel", "-r", "158", "-o", f"{B}/{k}.aiff", t)
    R("ffmpeg", "-loglevel", "error", "-y", "-i", f"{B}/{k}.aiff", "-ar", "44100", "-ac", "1", "-af", "highpass=f=80,acompressor=threshold=-18dB:ratio=3:makeup=2,loudnorm=I=-16:TP=-2", f"{B}/{k}.wav")
    ND[k] = length(f"{B}/{k}.wav")
print({k: round(v, 1) for k, v in ND.items()})

# ------------------------------------------------------------ scene timeline
D = {"s1": ND["n1"] + 0.9, "s2": ND["n2"] + 1.0, "s3": ND["n3"] + 1.0, "s4": info["E"], "s5": info["A"], "s6": 3.6, "s7": info["B"], "s8": ND["n8"] + 1.2, "s9": ND["n9"] + 1.0, "s10": ND["n10"] + 2.4}
S = {}; t = 0.0
for k in ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"]:
    S[k] = round(t, 3); t += D[k]
TOTAL = round(t, 2); print("scenes", S, "total", TOTAL)
assert TOTAL < 179.5, TOTAL
NS = {"n1": S["s1"] + 0.5, "n2": S["s2"] + 0.4, "n3": S["s3"] + 0.4, "n4a": S["s4"] + 0.0, "n4b": S["s4"] + info["E_marks"]["replied"] + 0.1, "n5": S["s5"] + 0.4, "n6": S["s6"] + 0.3,
      "n7": S["s7"] + info["B_marks"]["hangup"] - 0.2, "n8": S["s8"] + 0.5, "n9": S["s9"] + 0.5, "n10": S["s10"] + 0.8}
# subtitle sentences with start/end proportional to characters
SUBS = []; SENT = {}
for k, text in NARR.items():
    sents = [x.strip() for x in re.split(r"(?<=[.!?])\s+", text) if x.strip()]; tot = sum(len(x) for x in sents); pos = NS[k]; SENT[k] = []
    for x in sents:
        d = ND[k] * len(x) / tot; SUBS.append((round(pos, 2), round(pos + d + 0.15, 2), x)); SENT[k].append((round(pos, 2), round(pos + d, 2))); pos += d

# ------------------------------------------------------------ composition
tpl = open("/tmp/film/film.template.html").read()
shutil.copy(f"{B}/demoE.mp4", PROJ); shutil.copy(f"{B}/demoA.mp4", PROJ); shutil.copy(f"{B}/demoB.mp4", PROJ)
cfg = {"S": S, "D": {k: round(v, 3) for k, v in D.items()}, "SENT": SENT, "SUBS": SUBS, "I": info, "TOTAL": TOTAL}
html = tpl.replace("/*CFG*/", "const CFG = " + json.dumps(cfg, ensure_ascii=False) + ";")
for k, v in S.items(): html = html.replace(f"%%{k}_start%%", str(v))
for k, v in D.items(): html = html.replace(f"%%{k}_dur%%", str(round(v, 3)))
html = html.replace("%%TOTAL%%", str(TOTAL))
open(f"{PROJ}/index.html", "w").write(html)

# ------------------------------------------------------------ audio mix (speech bus, ducked music, sfx)
items = [(f"{B}/{k}.wav", NS[k], 1.0) for k in NARR]
for k, f in (("s4", "demoE"), ("s5", "demoA"), ("s7", "demoB")):
    R("ffmpeg", "-loglevel", "error", "-y", "-i", f"{B}/{f}.mp4", "-vn", "-ar", "44100", "-ac", "2", f"{B}/{f}_a.wav"); items.append((f"{B}/{f}_a.wav", S[k], 1.0))
sfx = [(f"{B}/ring.wav", S["s6"] + 0.1, 0.8), (f"{B}/ding.wav", S["s7"] + info["B_marks"]["scheduled"] - 0.1, 0.8), (f"{B}/thump.wav", S["s1"] + SENT["n1"][-1][0] - 0.1, 0.8)]
for k in ["s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10"]: sfx.append((f"{B}/whoosh.wav", S[k] - 0.15, 0.45))
def bus(lst, tag):
    ins = []; f = []
    for i, (p, t0, v) in enumerate(lst):
        ins += ["-i", p]; ms = int(t0 * 1000); f.append(f"[{i}:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay={ms}|{ms},volume={v}[a{i}]")
    g = ";".join(f) + ";" + "".join(f"[a{i}]" for i in range(len(lst))) + f"amix=inputs={len(lst)}:normalize=0:dropout_transition=0,apad=whole_dur={TOTAL},atrim=0:{TOTAL}[o]"
    out = f"{B}/{tag}_bus.wav"; R("ffmpeg", "-loglevel", "error", "-y", *ins, "-filter_complex", g, "-map", "[o]", out); return out
speech = bus(items, "speech"); fx = bus(sfx, "fx")
R("ffmpeg", "-loglevel", "error", "-y", "-i", speech, "-i", f"{B}/music.wav", "-i", fx, "-filter_complex",
  f"[0:a]asplit=2[sp][sc];[1:a]volume=0.22,atrim=0:{TOTAL}[m];[m][sc]sidechaincompress=threshold=0.015:ratio=10:attack=15:release=500[md];"
  f"[sp]equalizer=f=3200:t=q:w=1.2:g=2.5[spe];[spe][md][2:a]amix=inputs=3:normalize=0:dropout_transition=0,alimiter=limit=0.95,loudnorm=I=-15:TP=-1.5:LRA=9[o]", "-map", "[o]", "-ar", "44100", "-ac", "2", "/tmp/film/out/audio.wav")
print("audio ok", length("/tmp/film/out/audio.wav"))
