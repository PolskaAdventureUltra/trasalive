"""Rysuje obrazki do instrukcji instalacji (karta „Ikonka na telefonie”) dla Rolnik – PAU i Agro – PAU.
Uruchom w głównym folderze repo: python rolnik/_narzedzia/instalacja.py
Nazwy przycisków: podręcznik iPhone'a (iOS 26/27) i Pomoc Google Chrome, stan na 17.12.2026."""
import base64
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
APPS = {"rolnik": ("Rolnik – PAU", "#1c5a33"), "agro": ("Agro – PAU", "#1f4e5f")}
INK, MUTED, LINE, RED = "#1b261e", "#6b746d", "#d5d8d5", "#d9281a"
W = 320


def t(x, y, s, size=16, fill=INK, w=400, a="start"):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{w}" text-anchor="{a}">{s}</text>'


def r(x, y, w, h, rx=0, fill="#fff", stroke="none", sw=1):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def ring(x, y, w, h, rx=14):
    """Czerwona obwódka: tu stuknij."""
    return r(x, y, w, h, rx, "none", RED, 4)


def dots(x, y, pion=False, fill=INK):
    return "".join(f'<circle cx="{x + (0 if pion else d)}" cy="{y + (d if pion else 0)}" r="2.6" fill="{fill}"/>' for d in (-8, 0, 8))


def share(x, y, c=INK):
    """Kwadrat ze strzałką w górę (środek w x, y)."""
    return (f'<path d="M{x-4} {y-3}h-5v14h18v-14h-5M{x} {y+5}v-17M{x-5} {y-7}l5-5 5 5" fill="none" stroke="{c}" '
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')


def plus(x, y):
    return r(x - 9, y - 9, 18, 18, 4, "none", INK, 2) + f'<path d="M{x-4} {y}h8M{x} {y-4}v8" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'


def svg(h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {h}" width="{W}" height="{h}" '
            f'font-family="system-ui, -apple-system, Roboto, \'Segoe UI\', sans-serif">{r(0, 0, W, h, 0, "#e9ecea")}{body}</svg>\n')


def obrazki(app, nazwa, kolor):
    ikona = base64.b64encode((REPO / app / "icons/icon-180.png").read_bytes()).decode()
    ico = lambda x, y, s: f'<image x="{x}" y="{y}" width="{s}" height="{s}" href="data:image/png;base64,{ikona}"/>'
    adres = f"trasalive.pl/{app}"
    strona = lambda y, h: r(0, y, W, h, 0, "#fff") + r(0, y, W, 34, 0, kolor) + t(16, y + 23, nazwa, 15, "#fff", 700)
    pulpit = (r(0, 0, W, 150, 0, "#b9cfdc") + "".join(r(x, 26, 60, 60, 14, "#ffffff", "none") for x in (24, 236))
              + ico(130, 26, 60) + t(160, 108, nazwa, 14, INK, 600, "middle") + ring(104, 14, 112, 106, 18))
    o = {}
    # iPhone
    kompas = (f'<circle cx="60" cy="62" r="33" fill="#fff" stroke="{LINE}"/><circle cx="60" cy="62" r="28" fill="#1e88e5"/>'
              '<path d="M78 44L65 67 55 57z" fill="#e53935"/><path d="M42 80l13-23 10 10z" fill="#fff"/>')
    o["iphone-1"] = svg(124, kompas + t(60, 114, "Safari", 14, INK, 600, "middle")
                        + r(110, 38, 194, 48, 24, "#fff", LINE) + t(207, 68, adres, 17, INK, 600, "middle"))
    o["iphone-2"] = svg(150, strona(0, 84) + r(16, 48, 200, 10, 5, "#e4e6e4") + r(16, 66, 150, 10, 5, "#e4e6e4")
                        + r(0, 84, W, 66, 0, "#f4f5f4")
                        + '<circle cx="36" cy="117" r="20" fill="#fff"/><path d="M40 109l-8 8 8 8" fill="none" stroke="#6b746d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
                        + r(66, 97, 188, 40, 20) + t(160, 122, "trasalive.pl", 16, INK, 400, "middle")
                        + '<circle cx="284" cy="117" r="20" fill="#fff"/>' + dots(284, 117) + ring(259, 92, 50, 50, 25))
    o["iphone-3"] = svg(150, r(60, 14, 244, 122, 20, "#fff", LINE) + share(88, 42) + t(114, 47, "Udostępnij", 18, INK, 600)
                        + f'<path d="M76 74h212" stroke="{LINE}"/>'
                        + r(80, 88, 16, 12, 3, "#e4e6e4") + r(114, 90, 130, 9, 4, "#e4e6e4") + r(80, 113, 16, 12, 3, "#e4e6e4") + r(114, 115, 100, 9, 4, "#e4e6e4")
                        + ring(66, 19, 232, 47))
    o["iphone-4"] = svg(190, r(12, 12, 296, 166, 20)
                        + r(30, 30, 150, 9, 4, "#e4e6e4") + r(272, 26, 16, 16, 4, "#e4e6e4") + f'<path d="M28 56h264M28 112h264" stroke="{LINE}"/>'
                        + t(30, 90, "Do ekranu głównego", 18, INK, 600) + plus(280, 84) + ring(18, 60, 284, 48)
                        + t(30, 148, "Edytuj czynności…", 16, "#1769c2"))
    o["iphone-5"] = svg(190, r(12, 12, 296, 166, 20) + t(28, 43, "Anuluj", 16, "#1769c2") + t(292, 43, "Dodaj", 17, "#1769c2", 700, "end") + ring(234, 20, 68, 35)
                        + ico(28, 66, 42) + t(82, 93, nazwa, 17, INK, 600) + f'<path d="M28 122h264" stroke="{LINE}"/>'
                        + t(28, 154, "Otwórz jako aplikację www", 15.5) + r(246, 135, 46, 28, 14, "#34b556") + '<circle cx="278" cy="149" r="12" fill="#fff"/>' + ring(239, 128, 60, 42, 21))
    o["iphone-6"] = svg(130, pulpit)
    # Android
    o["android-1"] = svg(140, r(0, 0, W, 56, 0, "#f4f5f4") + r(14, 9, 244, 38, 19, "#fff", LINE) + t(32, 34, adres, 16)
                         + dots(290, 28, True) + ring(268, 6, 44, 44, 22) + strona(56, 84) + r(16, 104, 200, 10, 5, "#e4e6e4") + r(16, 121, 150, 10, 5, "#e4e6e4"))
    o["android-2"] = svg(170, r(34, 12, 274, 146, 12, "#fff", LINE)
                         + r(54, 30, 18, 18, 4, "#e4e6e4") + r(86, 35, 110, 9, 4, "#e4e6e4")
                         + r(55, 72, 14, 23, 3, "none", INK, 2) + f'<path d="M62 77v9M58.500 83l3.500 3.500 3.500-3.500" fill="none" stroke="{INK}" stroke-width="1.8"/>'
                         + t(84, 90, "Zainstaluj i utwórz skrót", 16.5, INK, 600) + ring(40, 60, 262, 48)
                         + r(54, 125, 18, 18, 4, "#e4e6e4") + r(86, 130, 140, 9, 4, "#e4e6e4"))
    o["android-3"] = svg(160, r(12, 12, 296, 136, 22) + ico(30, 30, 46) + t(90, 51, nazwa, 17, INK, 700) + t(90, 71, "trasalive.pl", 14, MUTED)
                         + t(160, 120, "Anuluj", 16, "#1769c2", 500, "middle") + r(202, 98, 92, 34, 17, "#1769c2") + t(248, 120, "Zainstaluj", 15.5, "#fff", 600, "middle")
                         + ring(195, 91, 106, 48, 24))
    o["android-4"] = o["iphone-6"]
    return o


for app, (nazwa, kolor) in APPS.items():
    cel = REPO / app / "instalacja"
    cel.mkdir(exist_ok=True)
    for plik, s in obrazki(app, nazwa, kolor).items():
        (cel / f"{plik}.svg").write_bytes(s.encode("utf-8"))
    print(app, "gotowe")
