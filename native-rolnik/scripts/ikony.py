# Ikony i ekran startowy Android + iOS + ikona do sklepu (kiełek nad polem, ten sam rysunek co rolnik/_narzedzia/ikony.py).
# Uruchom w native-rolnik:  python scripts/ikony.py
from PIL import Image, ImageChops, ImageDraw
from pathlib import Path
S, ZIEL = 2048, "#1c5a33"
def rysuj(k=1.0):  # k < 1 = mniejszy rysunek, tło dalej do krawędzi (ikony przycinane przez telefon)
    p = lambda v: (v - 1024) * k + 1024
    im = Image.new("RGB", (S, S), ZIEL); d = ImageDraw.Draw(im)
    d.ellipse((p(-500), p(1330), p(S + 500), p(1330) + 2600), fill="#e9b949")
    for x in (-250, 250, 750, 1298, 1798, 2298): d.line((1024, p(1330), p(x), p(S)) if k == 1 else (1024, p(1330), 1024 + (x - 1024) * 1.0, S), fill="#c18f25", width=round(34 * k))
    d.line((1024, p(1440), 1024, p(860)), fill="white", width=round(84 * k))
    def el(b):
        m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).ellipse([p(v) for v in b], fill=255); return m
    lisc = ImageChops.multiply(el((1000, 330, 1640, 970)), el((980, 480, 1700, 1200)))
    for m in (lisc, lisc.transpose(Image.FLIP_LEFT_RIGHT)): im.paste("white", (0, 0), m)
    return im
pelna, mala = rysuj(), rysuj(0.66)
res = Path("android/app/src/main/res")
for n, f in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    s, a = round(48 * f), round(108 * f)
    k = pelna.resize((s, s), Image.LANCZOS); k.save(res / f"mipmap-{n}/ic_launcher.png")
    m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).ellipse((0, 0, S - 1, S - 1), fill=255)
    o = k.convert("RGBA"); o.putalpha(m.resize((s, s), Image.LANCZOS)); o.save(res / f"mipmap-{n}/ic_launcher_round.png")
    mala.resize((a, a), Image.LANCZOS).save(res / f"mipmap-{n}/ic_launcher_foreground.png")
def start(w, h):
    r = int(min(w, h) * 0.3); t = Image.new("RGB", (w, h), ZIEL); z = pelna.resize((r, r), Image.LANCZOS)
    m = Image.new("L", (r * 4, r * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, r * 4 - 1, r * 4 - 1), r, fill=255)
    t.paste(z, ((w - r) // 2, (h - r) // 2), m.resize((r, r), Image.LANCZOS)); return t
for p in res.glob("drawable*/splash.png"): start(*Image.open(p).size).save(p, optimize=True)
A = Path("ios/App/App/Assets.xcassets")
pelna.resize((1024, 1024), Image.LANCZOS).save(A / "AppIcon.appiconset/AppIcon-512@2x.png")
sp = start(2732, 2732)
for p in (A / "Splash.imageset").glob("*.png"): sp.save(p, optimize=True)
Path("sklep").mkdir(exist_ok=True); pelna.resize((512, 512), Image.LANCZOS).save("sklep/ikona-512.png")
print("ikony gotowe")
