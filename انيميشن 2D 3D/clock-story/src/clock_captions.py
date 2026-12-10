# Word-by-word Arabic captions as a transparent PNG sequence (1080x1920, 30 fps), lower-middle inside the safe area.
# Whole words, laid out right to left; the spoken word is gold, the rest white, dark plum outline. Font: Cairo (OFL).
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont

FPS, TOTAL, W, H = 30, 1434, 1080, 1920
words = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
font = ImageFont.truetype(sys.argv[3], 96, layout_engine=ImageFont.Layout.RAQM)
try:
    font.set_variation_by_axes([900])
except Exception:
    font.set_variation_by_name("Black")
clean = lambda w: re.sub(r"[…،,.]", "", w)

# phrases: break after punctuation, max 3 words
chunks, cur = [], []
for i, w in enumerate(words):
    cur.append(i)
    if len(cur) == 3 or re.search(r"[…،,.؟?]$", w["word"]) or i == len(words) - 1:
        chunks.append(cur); cur = []

def chunk_at(t):
    for c in chunks:
        a, b = words[c[0]]["start"] - 0.05, words[c[-1]]["end"] + 0.25
        nxt = chunks.index(c) + 1
        if nxt < len(chunks): b = min(b, words[chunks[nxt][0]]["start"] - 0.05)
        if a <= t < b: return c
    return None

GAP, Y, INK, GOLD = 26, 1330, (43, 25, 48), (255, 205, 70)
cache = {}
blank = Image.new("RGBA", (W, H), (0, 0, 0, 0))
for f in range(TOTAL):
    t = f / FPS
    c = chunk_at(t)
    act = None
    if c:
        for i in c:
            if words[i]["start"] - 0.03 <= t: act = i
    key = (tuple(c) if c else None, act)
    if key not in cache:
        img = blank.copy()
        if c:
            d = ImageDraw.Draw(img)
            txt = [clean(words[i]["word"]) for i in c]
            ws = [d.textlength(s, font=font, direction="rtl", language="ar") for s in txt]
            total = sum(ws) + GAP * (len(ws) - 1)
            x = (W + total) / 2  # right edge; first word sits on the right
            for i, s, w in zip(c, txt, ws):
                x -= w
                d.text((x, Y), s, font=font, fill=GOLD if i == act else (255, 255, 255), stroke_width=9, stroke_fill=INK,
                       direction="rtl", language="ar", anchor="ls")
                x -= GAP
        cache[key] = img
    cache[key].save(f"{out}/c_{f:04d}.png")
print("chunks", len(chunks), "states", len(cache))
