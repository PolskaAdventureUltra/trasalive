# Zamienia TopoJSON lądów na siatkę kropek (lat, lon) do globusa 3D.
import json, math, sys
src, out = sys.argv[1], sys.argv[2]
t = json.load(open(src, encoding="utf-8"))
sx, sy = t["transform"]["scale"]; tx, ty = t["transform"]["translate"]
arcs = []
for a in t["arcs"]:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def arc(i): return arcs[i] if i >= 0 else arcs[~i][::-1]
def ring(idx):
    r = []
    for i in idx:
        p = arc(i); r.extend(p if not r else p[1:])
    return r
polys = []
for g in t["objects"]["land"]["geometries"]:
    ps = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
    for poly in ps:
        rings = [ring(r) for r in poly]
        xs = [p[0] for p in rings[0]]
        if max(xs) - min(xs) > 180:  # wielokąt przecina linię zmiany daty → rozwiń długości
            rings = [[(x + 360 if x < 0 else x, y) for x, y in r] for r in rings]
            xs = [p[0] for p in rings[0]]
        ys = [p[1] for p in rings[0]]
        polys.append((min(xs), max(xs), min(ys), max(ys), rings))
def inside(r, x, y):
    c = False; n = len(r)
    for i in range(n):
        x1, y1 = r[i]; x2, y2 = r[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def land(x0, y):
    for a, b, c, d, rings in polys:
        for x in (x0, x0 + 360):
            if a <= x <= b and c <= y <= d and inside(rings[0], x, y) and not any(inside(h, x, y) for h in rings[1:]):
                return True
    return False
step = 1.6; res = []
lat = -58.0
while lat <= 82:
    n = max(1, int(360 * math.cos(math.radians(lat)) / step))
    for k in range(n):
        lon = -180 + (k + 0.5) * 360 / n
        if land(lon, lat): res.append((round(lat * 10), round(lon * 10)))
    lat += step
flat = ",".join(f"{a},{b}" for a, b in res)
open(out, "w", encoding="utf-8").write('"use strict";\n// Kropki lądów (lat*10, lon*10) z Natural Earth 110m (domena publiczna) przez world-atlas.\nconst LAND = [' + flat + "];\n")
print(len(res), "kropek")
