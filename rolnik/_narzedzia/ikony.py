# Ikony PAU Rolnik (kiełek nad polem). Uruchom: python rolnik/_narzedzia/ikony.py
from PIL import Image, ImageChops, ImageDraw
from pathlib import Path
S = 2048
im = Image.new("RGB", (S, S), "#1c5a33"); d = ImageDraw.Draw(im)
d.pieslice((-500, 1330, S + 500, 3300), 180, 360, fill="#e9b949")
for x in (-250, 250, 750, 1298, 1798, 2298): d.line((1024, 1330, x, S), fill="#c18f25", width=34)
d.line((1024, 1440, 1024, 860), fill="white", width=84)
def ellipse(box):
    m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).ellipse(box, fill=255); return m
leaf = ImageChops.multiply(ellipse((1000, 330, 1640, 970)), ellipse((980, 480, 1700, 1200)))
for m in (leaf, leaf.transpose(Image.FLIP_LEFT_RIGHT)): im.paste("white", (0, 0), m)
out = Path(__file__).parent.parent / "icons"; out.mkdir(exist_ok=True)
for n in (32, 180, 192, 512): im.resize((n, n), Image.LANCZOS).save(out / f"icon-{n}.png", optimize=True)
