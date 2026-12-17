"use strict";
// © 2026 Polska Adventure Ultra / TrasaLive. Wszelkie prawa zastrzeżone.
// Kreska: własna postać PAU z JEDNEJ ciągłej linii. Linia ziemi podnosi się, obrysowuje ludzika (plecak, czupryna) i wraca na ziemię.
// Współrzędne postaci: x w prawo, y w górę, 0 = ziemia między stopami, wzrost ok. 330.
const Kreska = (() => {
  // [x, y, 1] = ostry róg, [x, y] = łagodny łuk
  const gladko = (P) => {
    const w = [], n = P.length;
    for (let i = 0; i < n - 1; i++) {
      const b = P[i], c = P[i + 1], a = b[2] || !i ? b : P[i - 1], d = c[2] || i + 2 >= n ? c : P[i + 2];
      const k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
      for (let j = 0; j < k; j++) {
        const u = j / k, u2 = u * u, u3 = u2 * u, f = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u3);
        w.push([f(0), f(1)]);
      }
    }
    w.push([P[n - 1][0], P[n - 1][1]]); return w;
  };
  // ręka = wypustka obrysu od barku do dłoni (r = [x, y] dłoni, zg = ugięcie łokcia)
  const reka = (b, r, zg) => {
    const dx = r[0] - b[0], dy = r[1] - b[1], d = Math.hypot(dx, dy) || 1, e = [dx / d, dy / d], n = [-e[1], e[0]], L = [b[0] + dx * .5 + n[0] * zg, b[1] + dy * .5 + n[1] * zg];
    const p = (o, t, s) => [o[0] + e[0] * t + n[0] * s, o[1] + e[1] * t + n[1] * s];
    const w = [p(b, 10, 10), p(L, 0, 10), p(r, -16, 10), p(r, -4, 15), p(r, 10, 13), p(r, 18, 0), p(r, 10, -13), p(r, -4, -15), p(r, -16, -10), p(L, 0, -9), [...p(b, 14, -11), 1]];
    return w;
  };
  // Głowy kolegów Kreski: ten sam styl jednej linii, inna fryzura. H = punkt głowy, w = wiatr (kołysanie)
  const FRYZURY = {
    b: (H, w) => [H(-40, 214), H(-54, 238), H(-52, 268), H(-42, 288, 1), H(-58 + w * .5, 306, 1), H(-30, 303, 1), H(-30 + w, 335, 1), H(-6, 311, 1), H(8 + w, 342, 1), H(20, 305, 1), H(42, 287), H(51, 264)],
    r: (H, w) => [H(-38, 213), H(-48, 226, 1), H(-76, 212 + w), H(-112, 186 + w * 2, 1), H(-96, 234 + w), H(-56, 254, 1), H(-55, 276), H(-38, 301), H(-4, 315), H(28, 305), H(47, 283)],
    k: (H) => [H(-40, 214), H(-54, 238), H(-53, 275), H(-37, 301), H(-4, 315), H(28, 305), H(47, 287, 1), H(90, 283), H(90, 271), H(53, 269, 1)],
    n: (H) => [H(-40, 214), H(-54, 238), H(-53, 270), H(-44, 291, 1), H(-72, 298), H(-76, 328), H(-50, 343), H(-26, 330), H(-21, 311, 1), H(4, 315), H(29, 305), H(48, 283)],
  };
  // q: {h: kucnięcie (0..), le: pochylenie, st: [tylna, przednia stopa], d: dłoń z przodu, t: dłoń z tyłu albo null, zd, zt: łokcie, cz: kołysanie czupryny, m: mina, o: 0 = mrugnięcie, pl: kolor plecaka}
  const poza = (q = {}) => ({ h: 0, le: .03, st: [-24, 24], d: [76, 108], t: null, zd: 14, zt: 12, cz: 0, gl: 0, m: "s", o: 1, pl: "#e5172f", wl: "b", nogi: 1, ...q });
  const obrys = (q0) => {
    const q = poza(q0), [[a, ay], [b, by]] = q.st.map((s) => Array.isArray(s) ? s : [s, 0]), G = (x, y, r) => { const k = y * q.le, yy = y - q.h * Math.min(1, y / 90); return r ? [x + k, yy, 1] : [x + k, yy]; };
    const glowa = G(0, 206), H = (x, y, r) => { const c = Math.cos(q.gl), s = Math.sin(q.gl), v = y - 206, X = glowa[0] + x * c + v * s, Y = glowa[1] - x * s + v * c; return r ? [X, Y, 1] : [X, Y]; };
    const tyl = [[a - 17, ay, 1], [a - 15, ay + 14], G(a * .7 - 14 + ay * .35, 48 + ay * .6)];
    const P = [...(q.nogi ? tyl : []), G(-31, 92, 1),
      // plecak
      G(-62, 94), G(-76, 108), G(-78, 140), G(-72, 170), G(-52, 182), G(-27, 178, 1)];
    const i1 = q.nogi ? 3 : 0, i2 = P.length;
    if (q.t) P.push(...reka(G(-26, 180), q.t, q.zt));
    P.push(H(-13, 203, 1),
      // głowa z czupryną
      ...FRYZURY[q.wl](H, q.cz), H(54, 254, 1), H(64, 250), H(62, 240), H(52, 238, 1), H(46, 220), H(28, 207), H(13, 203, 1));
    P.push(G(24, 192), ...reka(G(28, 174), q.d, q.zd));
    P.push(G(31, 118), G(29, 90, q.nogi ? 0 : 1));
    if (q.nogi) P.push(G(b * .7 + 15 + by * .35, 48 + by * .6), [b + 14, by + 20], [b + 32, by + 15], [b + 36, by, 1], [b - 11, by, 1], [b - 9, by + 20], G(b * .45 + 1 + by * .3, 48 + by * .5), G(1, 78, 1),
      G(a * .45 + 1 + ay * .3, 48 + ay * .5), [a + 11, ay + 20], [a + 27, ay + 14], [a + 31, ay, 1], [a - 17, ay, 1], ...(ay || by ? [] : [[b + 36, 0, 1]]));
    else P.push(G(-31, 92, 1));
    return { linia: gladko(P), plecak: gladko(P.slice(i1, i2)), H, q };
  };
  const rysujSciezke = (c, p) => { c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); };
  // c: kontekst; na(p) = punkt postaci → punkt ekranu; lewo/prawo: punkty ziemi (ekran); s: skala; tlo: wypełnienie ludzika
  const rysuj = (c, q0, { na, s, lewo = [], prawo = [], gr = 9, kol = "#fffdf6", tlo = null, cien = null, ile = 1 }) => {
    const o = obrys(q0), m = (p) => p.map(na), linia = [...lewo, ...m(o.linia), ...prawo], { H, q } = o;
    c.save(); c.lineCap = c.lineJoin = "round";
    if (ile < 1) { let L = 0; for (let i = 1; i < linia.length; i++) L += Math.hypot(linia[i][0] - linia[i - 1][0], linia[i][1] - linia[i - 1][1]); c.setLineDash([L * ile, L * 2]); }
    else { if (tlo) { rysujSciezke(c, m(o.linia)); c.fillStyle = tlo; c.fill(); } rysujSciezke(c, m(o.plecak)); c.closePath(); c.fillStyle = q.pl; c.fill(); }
    if (ile >= 1 && q.czapka) { // kask, czapka albo włosy: kolor nad czołem, przycięty do obrysu
      c.save(); rysujSciezke(c, m(o.linia)); c.clip(); rysujSciezke(c, [[-84, 276], [51, 278], [96, 262], [96, 360], [-84, 360]].map((v) => na(H(v[0], v[1])))); c.closePath(); c.fillStyle = q.czapka; c.fill(); c.restore();
      rysujSciezke(c, [[-54, 276], [50, 278]].map((v) => na(H(v[0], v[1])))); c.lineWidth = gr * .8; c.strokeStyle = kol; c.stroke();
    }
    if (cien) { c.save(); c.lineCap = "butt"; c.translate(0, gr * .62); rysujSciezke(c, [...lewo, ...prawo]); c.lineWidth = gr; c.strokeStyle = cien; c.stroke(); c.restore(); }
    rysujSciezke(c, linia); c.lineWidth = gr; c.strokeStyle = kol; c.stroke(); c.setLineDash([]);
    if (ile >= 1) {
      const kr = (p, w) => { rysujSciezke(c, p.map((v) => na(H(v[0], v[1])))); c.lineWidth = w * s; c.strokeStyle = kol; c.stroke(); };
      if (q.okulary) { for (const x of [14, 39]) { const e = na(H(x, 258)); c.beginPath(); c.arc(e[0], e[1], 13 * s, 0, 7); c.lineWidth = 5 * s; c.strokeStyle = q.okulary; c.stroke(); } rysujSciezke(c, [[1, 259], [-40, 263]].map((v) => na(H(v[0], v[1])))); c.stroke(); }
      for (const x of [14, 37]) if (q.m === "x") { kr([[x - 7, 251], [x + 7, 265]], 6); kr([[x + 7, 251], [x - 7, 265]], 6); } else if (q.o && q.m !== "r") { const e = na(H(x, 258)); c.beginPath(); c.ellipse(e[0], e[1], 5.5 * s, (q.m === "o" ? 11 : 9) * s, 0, 0, 7); c.fillStyle = kol; c.fill(); } else kr(q.m === "r" ? gladko([[x - 8, 254], [x, 264], [x + 8, 254]]) : [[x - 6, 257], [x + 6, 257]], 6);
      if (q.m === "u" || q.m === "r") { rysujSciezke(c, gladko([[10, 238, 1], [14, 226], [25, 220], [36, 226], [40, 238, 1]]).map((v) => na(H(v[0], v[1])))); c.closePath(); c.fillStyle = kol; c.fill(); }
      else if (q.m === "o") { const e = na(H(26, 230)); c.beginPath(); c.arc(e[0], e[1], 7 * s, 0, 7); c.lineWidth = 5 * s; c.strokeStyle = kol; c.stroke(); }
      else if (q.m === "t") kr(gladko([[10, 228], [18, 234], [27, 227], [37, 233]]), 6);
      else if (q.m === "x") kr(gladko([[12, 226], [25, 233], [38, 225]]), 6);
      else kr(gladko([[13, 234], [25, 227], [37, 234]]), 6);
    }
    c.restore();
  };
  const pozy = {
    stoi: (t = 0) => poza({ h: 2 + 2 * Math.sin(t * 2.6), cz: 3 * Math.sin(t * 2.1), d: [76, 106 + 2 * Math.sin(t * 2.6)], o: t % 3.7 > .13 ? 1 : 0 }),
    sunie: (t = 0) => poza({ le: .16, h: 5 + 4 * Math.sin(t * 12), st: [-34 + 14 * Math.sin(t * 6), 30 - 14 * Math.sin(t * 6)], d: [112 + 10 * Math.sin(t * 6), 158], zd: -12, cz: -12 + 4 * Math.sin(t * 9), m: "u" }),
    macha: (t = 0) => poza({ d: [136 + 12 * Math.sin(t * 8), 262 + 6 * Math.cos(t * 8)], zd: -16, cz: 4 * Math.sin(t * 4), m: "u", o: t % 3.1 > .13 ? 1 : 0 }),
    radosc: (t = 0) => poza({ h: 3 + 3 * Math.sin(t * 9), d: [134, 280 + 8 * Math.sin(t * 9)], t: [-124, 274 + 8 * Math.sin(t * 9 + 1)], zd: -16, zt: 16, cz: 6 * Math.sin(t * 9), m: "r" }),
    pokazuje: (t = 0) => poza({ d: [136, 190 + 3 * Math.sin(t * 3)], zd: -4, le: .06, m: "o" }),
  };
  return { obrys, rysuj, poza, pozy, gladko };
})();
if (typeof module !== "undefined") module.exports = Kreska;
