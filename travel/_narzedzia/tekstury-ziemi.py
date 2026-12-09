"""Tekstury globusa PAU Travel (2048x1024, rzut walcowy równoodległościowy).
Źródła (Wikimedia Commons):
  day.jpg    = Land_shallow_topo_2048 / Blue Marble (NASA, domena publiczna) – pełna rozdzielczość
  night.jpg  = The_earth_at_night.jpg (NASA Earth Observatory, domena publiczna)
  clouds.png = Transparent_Fair_Weather_Clouds_Map.png (CC0)
  alpha.png  = Land_shallow_topo_alpha_2048.png (NASA, maska lądu)
Wynik: img/earth-day.jpg (RGB) oraz img/earth-mix.jpg (R = światła nocą, G = chmury, B = woda).
Użycie: python tekstury-ziemi.py FOLDER_ZRODEL FOLDER_WYJSCIA
"""
import sys
from PIL import Image, ImageFilter, ImageOps
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
W, H = 2048, 1024
day = Image.open(f"{src}/day.jpg").convert("RGB").resize((W, H), Image.LANCZOS)
day.save(f"{out}/earth-day.jpg", quality=84, optimize=True, progressive=True)
night = Image.open(f"{src}/night.jpg").convert("L").resize((W, H), Image.LANCZOS)
night = night.point(lambda v: 0 if v < 18 else min(255, int((v - 18) * 1.25)))  # bez szumu tła
cl = Image.open(f"{src}/clouds.png")
cl = (cl.getchannel("A") if "A" in cl.getbands() else cl.convert("L")).resize((W, H), Image.LANCZOS)
land = Image.open(f"{src}/alpha.png").getchannel("A").resize((W, H), Image.LANCZOS)
water = ImageOps.invert(land).filter(ImageFilter.GaussianBlur(1.2))
Image.merge("RGB", (night, cl, water)).save(f"{out}/earth-mix.jpg", quality=88, optimize=True, progressive=True)
print("ok")
