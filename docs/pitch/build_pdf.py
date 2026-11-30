"""Renders deck_content.SLIDES to docs/Acorn_Deck.pdf via headless Chrome (text stays selectable).
Run: python docs/pitch/build_pdf.py"""
import html, os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from deck_content import SLIDES, THEMES

E = html.escape
CSS = """
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;700;800&display=swap');
@page { size: 1920px 1080px; margin: 0 }
* { box-sizing: border-box; margin: 0; padding: 0 }
body { font-family: 'Be Vietnam Pro', Arial, sans-serif; }
.s { width: 1920px; height: 1080px; position: relative; overflow: hidden; page-break-after: always; padding: 64px 96px 96px; display: flex; flex-direction: column; }
.top { display: flex; justify-content: space-between; align-items: baseline; font-size: 24px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; opacity: .85; }
.top b { font-size: 76px; font-weight: 800; opacity: .35; text-transform: none; letter-spacing: -.02em }
h1 { font-size: 84px; font-weight: 800; line-height: 1.04; letter-spacing: -.025em; margin-top: 26px; max-width: 1500px }
.sub { font-size: 31px; line-height: 1.4; margin-top: 22px; max-width: 1500px; opacity: .88 }
.body { margin-top: 44px; flex: 1; display: flex; gap: 28px; align-items: stretch }
.card { flex: 1; border-radius: 34px; padding: 36px 34px; display: flex; flex-direction: column; gap: 14px; }
.card .ic { font-size: 54px; line-height: 1 }
.card h3 { font-size: 36px; font-weight: 800; line-height: 1.12 }
.card p { font-size: 27px; line-height: 1.42; opacity: .92 }
.foot { position: absolute; left: 96px; bottom: 34px; font-size: 20px; opacity: .6 }
.pg { position: absolute; right: 96px; bottom: 34px; font-size: 20px; opacity: .6 }
.note { margin-top: 22px; font-size: 22px; line-height: 1.4; opacity: .85 }
div[style*='--x'] td { font-size: 22px; padding: 14px 20px; line-height: 1.32 } div[style*='--x'] th { font-size: 20px }
.cmp td { font-size: 19px !important; padding: 9px 16px !important; line-height: 1.25 !important } .cmp th { font-size: 17px !important }
table { width: 100%; border-collapse: separate; border-spacing: 0 9px; }
th { text-align: left; font-size: 22px; letter-spacing: .06em; text-transform: uppercase; padding: 0 24px 4px; opacity: .8 }
td { padding: 16px 22px; font-size: 24px; line-height: 1.35; vertical-align: top }
td:first-child { border-radius: 22px 0 0 22px; font-weight: 700 } td:last-child { border-radius: 0 22px 22px 0 }
.wave { display: flex; gap: 12px; align-items: center; height: 220px; margin-top: 40px }
.wave i { display: block; width: 18px; border-radius: 9px; }
.step { position: relative }
.num { width: 58px; height: 58px; border-radius: 50%; display: grid; place-items: center; font-size: 30px; font-weight: 800 }
.stat b { display: block; font-size: 120px; font-weight: 800; line-height: 1; letter-spacing: -.03em }
.stat span { display: block; font-size: 30px; font-weight: 700; margin-top: 14px; line-height: 1.25 }
.stat em { display: block; font-size: 20px; margin-top: 14px; opacity: .75; font-style: normal }
ul { list-style: none; display: flex; flex-direction: column; gap: 12px } li { font-size: var(--li, 24px); line-height: 1.35; padding-left: 28px; position: relative } li:before { content: '•'; position: absolute; left: 4px }
"""

def theme_css(t):
    th = THEMES[t]
    return f"background: linear-gradient(135deg,{th['bg']},{th['bg2']}); color:{th['fg']};"

def head(s, th, idx):
    return (f'<div class="top"><span>{E(s.get("label",""))}</span><b>{E(s.get("num",""))}</b></div>'
            f'<h1>{E(s["title"])}</h1>' + (f'<div class="sub">{E(s["sub"])}</div>' if s.get("sub") else ""))

def card_html(c, th, big=False):
    ic, t, p = c
    return (f'<div class="card" style="background:{th["card"]};color:{th["cardfg"]}"><div class="ic">{ic}</div>'
            f'<h3>{E(t)}</h3><p>{E(p)}</p></div>')

def render(s, i, n):
    th = THEMES[s["theme"]]; k = s["kind"]; acc = th["acc"]
    b = ""
    if k == "cover":
        bars = "".join(f'<i style="height:{h}px;background:{acc}"></i>' for h in [40,90,140,70,190,120,60,170,100,50,150,80,30,110,60,20])
        b = (f'<div class="top"><span>Pitch deck</span><span>Round 2</span></div>'
             f'<h1 style="font-size:210px;margin-top:70px;color:{acc}">{E(s["title"])}</h1>'
             f'<div class="sub" style="font-size:44px;max-width:800px">{E(s["sub"])}</div>'
             f'<div class="sub" style="font-size:28px;max-width:800px">{"<br>".join(E(x) for x in s["lines"])}</div>'
             f'<img src="{E(s["img"])}" style="position:absolute;right:80px;top:210px;width:880px;border-radius:28px;border:6px solid #111;box-shadow:14px 14px 0 rgba(0,0,0,.35)">')
    elif k in ("cards", "cards4"):
        b = head(s, th, i) + '<div class="body">' + "".join(card_html(c, th) for c in s["cards"]) + '</div>'
    elif k == "stats":
        st = "".join(f'<div class="card stat" style="background:{th["card"]}"><b style="color:{acc}">{E(a)}</b><span>{E(c)}</span><em>{E(d)}</em></div>' for a, c, d in s["stats"])
        b = head(s, th, i) + f'<div class="body" style="max-height:440px">{st}</div><div class="note">{E(s["note"])}</div>'
    elif k == "compare":
        hd = "".join(f'<th style="{"color:%s;opacity:1" % acc if j == 4 else ""}">{E(h)}</th>' for j, h in enumerate(s["head"]))
        rows = "".join("<tr>" + "".join((f'<td style="background:{acc if j == 4 else th["card"]};color:{"#111" if j == 4 else th["cardfg"]};font-weight:{800 if j in (0, 4) else 500}">{E(c)}</td>') for j, c in enumerate(r)) + "</tr>" for r in s["rows"])
        b = head(s, th, i) + f'<div class="cmp" style="margin-top:8px;--x:1"><table><tr>{hd}</tr>{rows}</table></div><div class="note" style="font-weight:700;font-size:24px;margin-top:10px">{E(s["note"])}</div>'
    elif k == "shots":
        sh = "".join(f'<div style="flex:1;display:flex;flex-direction:column;gap:16px"><img src="{E(p)}" style="width:100%;border-radius:22px;border:5px solid #111;box-shadow:10px 10px 0 rgba(0,0,0,.3);object-fit:cover;object-position:top;height:420px"><div style="font-size:24px;font-weight:700">{E(c)}</div></div>' for p, c in s["shots"])
        b = head(s, th, i) + f'<div class="body" style="gap:34px;margin-top:34px">{sh}</div>'
    elif k == "flow":
        st = "".join(f'<div class="card" style="background:{th["card"]};padding:30px 26px"><div class="num" style="background:{acc};color:#111">{E(a)}</div><h3 style="font-size:34px">{E(t)}</h3><p style="font-size:22px">{E(p)}</p></div>' for a, t, p in s["steps"])
        b = head(s, th, i) + f'<div class="body">{st}</div>' + (f'<div class="note">{E(s["note"])}</div>' if s.get("note") else "")
    elif k == "table":
        hd = "".join(f"<th>{E(h)}</th>" for h in s["head"])
        rows = "".join("<tr>" + "".join(f'<td style="background:{th["card"]};color:{th["cardfg"]}">{E(c)}</td>' for c in r) + "</tr>" for r in s["rows"])
        size = "--x:1" if len(s["head"]) == 3 else ""
        b = head(s, th, i) + f'<div style="margin-top:30px;{size}"><table><tr>{hd}</tr>{rows}</table></div>'
    elif k == "market":
        tiers = "".join(f'<div class="card" style="background:{th["card"]};color:{th["cardfg"]}"><div style="font-weight:800;letter-spacing:.08em;color:{acc};font-size:26px">{E(a)}</div><div style="font-size:92px;font-weight:800;line-height:1">{E(v)}</div><h3 style="font-size:28px">{E(d)}</h3><p style="font-size:20px;opacity:.7">{E(src)}</p></div>' for a, v, d, src in s["tiers"])
        side = "".join(f"<li>{E(x)}</li>" for x in s["side"])
        b = (head(s, th, i) + f'<div class="body"><div style="flex:3;display:flex;gap:24px">{tiers}</div>'
             f'<div class="card" style="flex:1.3;background:{acc};color:#fff"><h3 style="font-size:32px">{E(s["side_title"])}</h3><ul>{side}</ul></div></div>'
             f'<div class="note">{E(s["side_note"])}</div>')
    elif k == "traction":
        cols = "".join(f'<div class="card" style="--li:21px;gap:10px;background:{th["card"]}"><h3 style="color:{acc}">{E(t)}</h3><ul>{"".join(f"<li>{E(x)}</li>" for x in items)}</ul></div>' for t, items in s["cols"])
        b = head(s, th, i) + f'<div class="body" style="max-height:520px">{cols}</div><div class="note">{E(s["note"])}</div>'
    elif k == "closing":
        ppl = "".join(f'<div class="card" style="flex:none;width:520px;background:{th["card"]}"><h3 style="font-size:44px">{E(a)}</h3><p style="font-size:28px;color:{acc}">{E(r)}</p></div>' for a, r in s["people"])
        b = (f'<div class="top"><span>Pitch deck</span><span></span></div><h1 style="font-size:190px;margin-top:70px;color:{acc}">{E(s["title"])}</h1>'
             f'<div class="sub" style="font-size:44px">{E(s["sub"])}</div><div class="body" style="flex:none;margin-top:60px">{ppl}</div><div class="foot" style="font-size:28px;opacity:.9">{E(s["foot"])}</div>')
    foot = "" if k == "closing" else f'<div class="foot">Acorn  |  Team Strand</div>'
    return f'<section class="s" style="{theme_css(s["theme"])}">{b}{foot}<div class="pg">{i} / {n}</div></section>'

doc = f'<!doctype html><html><head><meta charset="utf-8"><title>Acorn pitch deck</title><style>{CSS}</style></head><body>' + "".join(render(s, i + 1, len(SLIDES)) for i, s in enumerate(SLIDES)) + "</body></html>"
here = os.path.dirname(os.path.abspath(__file__)); out_html = os.path.join(here, "deck.html"); open(out_html, "w").write(doc)
pdf = os.path.abspath(os.path.join(here, "..", "Acorn_Deck.pdf"))
chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000", f"--print-to-pdf={pdf}", "file://" + out_html], check=True, capture_output=True)
print("wrote", pdf)
