"""Renders deck_content.SLIDES to docs/Acorn_Pitch.pptx (editable). Run: python docs/pitch/build_pptx.py"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from deck_content import SLIDES, THEMES

W, H = 13.333, 7.5
FONT = "Arial"
rgb = lambda h: RGBColor.from_string(h.lstrip("#").upper())
prs = Presentation(); prs.slide_width = Inches(W); prs.slide_height = Inches(H)

def tb(sl, x, y, w, h, text, size, color, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    s = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)); tf = s.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    lines = text if isinstance(text, list) else [text]
    for i, t in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = align
        r = p.add_run(); r.text = t; r.font.size = Pt(size); r.font.bold = bold; r.font.name = FONT; r.font.color.rgb = rgb(color)
        if i: p.space_before = Pt(size * 0.5)
    return s

def box(sl, x, y, w, h, fill, radius=0.08):
    s = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)); s.adjustments[0] = radius
    s.fill.solid(); s.fill.fore_color.rgb = rgb(fill); s.line.fill.background(); s.shadow.inherit = False
    return s

def head(sl, s, th):
    tb(sl, 0.65, 0.42, 6, 0.3, s.get("label", "").upper(), 11, th["fg"], True)
    tb(sl, 10.6, 0.25, 2.1, 0.7, s.get("num", ""), 34, th["fg"], True, PP_ALIGN.RIGHT)
    tb(sl, 0.65, 0.85, 11.2, 1.3, s["title"], 38, th["fg"] if s["theme"] != "brown" else th["acc"], True)
    if s.get("sub"): tb(sl, 0.65, 2.15, 11.2, 0.7, s["sub"], 15, th["fg"])

def cards(sl, items, th, y=3.05, h=3.5, big=False):
    n = len(items); gap = 0.22; w = (W - 1.3 - gap * (n - 1)) / n
    for i, c in enumerate(items):
        x = 0.65 + i * (w + gap); box(sl, x, y, w, h, th["card"])
        tb(sl, x + 0.25, y + 0.2, w - 0.5, 0.6, c[0], 26, th["cardfg"])
        tb(sl, x + 0.25, y + 0.85, w - 0.5, 0.6, c[1], 17 if n < 4 else 15, th["cardfg"], True)
        tb(sl, x + 0.25, y + 1.45, w - 0.5, h - 1.6, c[2], 12.5 if n < 4 else 11.5, th["cardfg"])

for idx, s in enumerate(SLIDES, 1):
    th = THEMES[s["theme"]]; sl = prs.slides.add_slide(prs.slide_layouts[6])
    sl.background.fill.solid(); sl.background.fill.fore_color.rgb = rgb(th["bg"]); k = s["kind"]
    if k == "cover":
        tb(sl, 0.65, 0.42, 6, 0.3, "PITCH DECK", 11, th["fg"], True)
        tb(sl, 0.65, 1.5, 8, 2.2, s["title"], 110, th["acc"], True)
        tb(sl, 0.65, 3.9, 6.3, 1.4, s["sub"], 22, th["fg"])
        tb(sl, 0.65, 5.5, 6.3, 0.8, s["lines"], 14, th["fg"])
        sl.shapes.add_picture(os.path.join(os.path.dirname(__file__), s["img"]), Inches(7.4), Inches(1.6), width=Inches(5.4))
        tb(sl, 0.65, 6.85, 10, 0.3, s["foot"], 11, th["fg"])
    elif k in ("cards", "cards4"):
        head(sl, s, th); cards(sl, s["cards"], th)
    elif k == "stats":
        head(sl, s, th); n = len(s["stats"]); gap = 0.22; w = (W - 1.3 - gap * (n - 1)) / n
        for i, (a, c, d) in enumerate(s["stats"]):
            x = 0.65 + i * (w + gap); box(sl, x, 3.05, w, 2.9, th["card"])
            tb(sl, x + 0.25, 3.25, w - 0.5, 1.0, a, 52, th["acc"], True); tb(sl, x + 0.25, 4.4, w - 0.5, 0.9, c, 16, th["fg"], True); tb(sl, x + 0.25, 5.35, w - 0.5, 0.5, d, 10.5, th["fg"])
        tb(sl, 0.65, 6.2, 12, 0.7, s["note"], 11.5, th["fg"])
    elif k == "compare":
        head(sl, s, th); widths = [3.0, 2.2, 2.2, 2.3, 2.4]; y = 3.0; x = 0.65
        for j, hd in enumerate(s["head"]): tb(sl, x + 0.1, y, widths[j], 0.3, hd.upper(), 10, th["acc"] if j == 4 else th["fg"], True); x += widths[j]
        y += 0.38
        for r in s["rows"]:
            x = 0.65
            for j, c in enumerate(r):
                box(sl, x + 0.03, y, widths[j] - 0.06, 0.52, th["acc"] if j == 4 else th["card"], 0.15)
                tb(sl, x + 0.12, y + 0.05, widths[j] - 0.24, 0.45, c, 9.5, "#111111" if j == 4 else th["cardfg"], j in (0, 4)); x += widths[j]
            y += 0.58
        tb(sl, 0.65, 6.85, 12, 0.3, s["note"], 12, th["fg"], True)
    elif k == "shots":
        head(sl, s, th); w = (W - 1.3 - 0.5) / 3
        for i, (pth, cap) in enumerate(s["shots"]):
            x = 0.65 + i * (w + 0.25); pic = sl.shapes.add_picture(os.path.join(os.path.dirname(__file__), pth), Inches(x), Inches(3.0), width=Inches(w))
            pic.crop_bottom = 0.45; pic.height = int(pic.height * 0.55); pic.line.color.rgb = rgb("#111111"); pic.line.width = Pt(2.5)
            tb(sl, x, 3.0 + w * 860 / 1360 * 0.55 + 0.15, w, 0.5, cap, 12, th["fg"], True)
    elif k == "flow":
        head(sl, s, th); n = len(s["steps"]); gap = 0.18; w = (W - 1.3 - gap * (n - 1)) / n
        for i, (a, t, p) in enumerate(s["steps"]):
            x = 0.65 + i * (w + gap); box(sl, x, 3.0, w, 3.6 if not s.get('note') else 3.55, th["card"])
            o = sl.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x + 0.2), Inches(3.2), Inches(0.5), Inches(0.5)); o.fill.solid(); o.fill.fore_color.rgb = rgb(th["acc"]); o.line.fill.background()
            tb(sl, x + 0.2, 3.2, 0.5, 0.5, a, 16, "#111111", True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)
            tb(sl, x + 0.2, 3.85, w - 0.4, 0.5, t, 17, th["fg"], True); tb(sl, x + 0.2, 4.4, w - 0.4, 2.2, p, 11.5, th["fg"])
        if s.get("note"): tb(sl, 0.65, 6.75, 12, 0.4, s["note"], 10.5, th["fg"])
    elif k == "table":
        head(sl, s, th); cols = len(s["head"]); widths = [3.6, 4.2, 4.3] if cols == 3 else [5.2, 6.9]
        y = 3.0; x0 = 0.65
        x = x0
        for j, hd in enumerate(s["head"]): tb(sl, x + 0.15, y, widths[j], 0.3, hd.upper(), 10, th["fg"], True); x += widths[j] + 0.0
        y += 0.38; rh = 0.62 if cols == 2 else 0.74
        for r in s["rows"]:
            box(sl, x0, y, sum(widths), rh - 0.08, th["card"], 0.2); x = x0
            for j, c in enumerate(r): tb(sl, x + 0.15, y + 0.07, widths[j] - 0.25, rh - 0.15, c, 10.5 if cols == 3 else 12, th["cardfg"], j == 0); x += widths[j]
            y += rh
    elif k == "market":
        head(sl, s, th); w = 2.75
        for i, (a, v, d, src) in enumerate(s["tiers"]):
            x = 0.65 + i * (w + 0.2); box(sl, x, 3.0, w, 3.2, th["card"])
            tb(sl, x + 0.2, 3.15, w - 0.4, 0.3, a, 13, th["acc"], True); tb(sl, x + 0.2, 3.5, w - 0.4, 0.9, v, 40, th["cardfg"], True)
            tb(sl, x + 0.2, 4.5, w - 0.4, 1.0, d, 13, th["cardfg"], True); tb(sl, x + 0.2, 5.55, w - 0.4, 0.6, src, 9.5, th["cardfg"])
        x = 0.65 + 3 * (w + 0.2); box(sl, x, 3.0, W - 0.65 - x, 3.2, th["acc"])
        tb(sl, x + 0.2, 3.15, W - 0.65 - x - 0.4, 0.8, s["side_title"], 15, "#ffffff", True); tb(sl, x + 0.2, 4.0, W - 0.65 - x - 0.4, 2.0, s["side"], 12, "#ffffff")
        tb(sl, 0.65, 6.4, 12, 0.6, s["side_note"], 10.5, th["fg"])
    elif k == "traction":
        head(sl, s, th); w = (W - 1.3 - 0.44) / 3
        for i, (t, items) in enumerate(s["cols"]):
            x = 0.65 + i * (w + 0.22); box(sl, x, 3.0, w, 3.4, th["card"]); tb(sl, x + 0.22, 3.15, w - 0.44, 0.4, t, 16, th["acc"], True); tb(sl, x + 0.22, 3.7, w - 0.44, 2.6, ["• " + it for it in items], 11.5, th["fg"])
        tb(sl, 0.65, 6.6, 12, 0.4, s["note"], 11.5, th["fg"])
    elif k == "closing":
        tb(sl, 0.65, 0.42, 6, 0.3, "PITCH DECK", 11, th["fg"], True); tb(sl, 0.65, 1.4, 11, 2.2, s["title"], 100, th["acc"], True); tb(sl, 0.65, 3.7, 11, 0.8, s["sub"], 22, th["fg"])
        for i, (a, r) in enumerate(s["people"]):
            x = 0.65 + i * 3.9; box(sl, x, 4.8, 3.6, 1.3, th["card"]); tb(sl, x + 0.25, 5.0, 3.1, 0.5, a, 22, th["fg"], True); tb(sl, x + 0.25, 5.6, 3.1, 0.4, r, 14, th["acc"])
        tb(sl, 0.65, 6.7, 12, 0.4, s["foot"], 13, th["fg"])
    if k != "closing": tb(sl, 0.65, 7.1, 5, 0.25, "Acorn  |  Team Strand", 9, th["fg"])
    tb(sl, 11.7, 7.1, 1.0, 0.25, f"{idx} / {len(SLIDES)}", 9, th["fg"], False, PP_ALIGN.RIGHT)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Acorn_Pitch.pptx"); prs.save(out); print("wrote", os.path.abspath(out))
