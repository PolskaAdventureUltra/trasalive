"use strict";
// Krajobraz z kresek, który zmienia się z trasą, i postać w drodze. Styl: białe kontury na czerni, jak w znaku PAU.
const KRAINY = [[0, "miasto"], [6, "pola"], [80, "miasto"], [95, "pola"], [300, "las"], [430, "wzgorza"], [560, "gory"], [1080, "wzgorza"], [1400, "gory"], [1620, "las"], [2130, "morze"], [2800, "wzgorza"], [3050, "jeziora"], [3420, "las"], [3680, "pola"], [3985, "miasto"]];
const kraina = (k) => KRAINY.filter((x) => x[0] <= k).pop()[1];
const Scena = (() => {
  const szum = (x) => Math.sin(x * .011) * .5 + Math.sin(x * .027 + 2) * .3 + Math.sin(x * .061 + 5) * .2;
  const los = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
  const zab = (x, t) => Math.abs(((x / t) % 1 + 1) % 1 * 2 - 1);
  const ramka = (c, ...q) => (c.roundRect ? c.roundRect(...q) : c.rect(...q.slice(0, 4))); // starsze telefony nie mają roundRect
  function postac(c, x, y, s, f, typ, idzie) {
    const w = idzie ? Math.sin(f * 9) : 0, p = (a, b) => [x + a * s, y - b * s];
    const l = (...q) => { c.beginPath(); q.forEach((v, i) => (i ? c.lineTo(...p(...v)) : c.moveTo(...p(...v)))); c.stroke(); };
    const kolo = (a, b, r) => { c.beginPath(); c.arc(...p(a, b), r * s, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) { const u = f * 5 * (idzie ? 1 : 0) + i * 1.05; l([a - Math.cos(u) * r, b + Math.sin(u) * r], [a + Math.cos(u) * r, b - Math.sin(u) * r]); } };
    const glowa = (a, b) => { c.beginPath(); c.arc(...p(a, b), 7 * s, 0, 7); c.fill(); };
    c.save(); c.lineCap = c.lineJoin = "round"; c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 4.5 * s;
    if (typ === "rower" || typ === "bieznia") {
      c.lineWidth = 2.2 * s; kolo(-21, 13, 13); kolo(23, 13, 13); c.lineWidth = 3 * s; l([-21, 13], [-8, 34], [17, 34], [0, 13], [-21, 13]); l([23, 13], [16, 40], [23, 42]);
      c.lineWidth = 4.5 * s; const u = -f * 5 * (idzie ? 1 : 0); l([-9, 40], [8, 30], [Math.cos(u) * 6, 13 + Math.sin(u) * 6]); l([-9, 40], [3, 62], [20, 44]); glowa(8, 74); c.strokeStyle = "#ff6a2b"; c.lineWidth = 8 * s; l([-7, 46], [0, 58]);
    } else if (typ === "woda") {
      c.lineWidth = 4 * s; l([-44, 8], [-34, 0], [34, 0], [46, 9], [-44, 8]); c.lineWidth = 4.5 * s; l([0, 8], [2, 32]); l([2, 28], [14, 22 + w * 5]); glowa(3, 44); c.strokeStyle = "#ff6a2b"; l([-22, 22 - w * 14], [34, 22 + w * 14]);
    } else if (typ === "wozek") {
      c.lineWidth = 2.4 * s; kolo(-4, 15, 15); kolo(21, 5, 5); c.lineWidth = 4.5 * s; l([-8, 22], [12, 22], [18, 7], [27, 7]); l([-8, 22], [-7, 46]); l([-7, 42], [4 + w * 5, 32]); glowa(-5, 57); c.strokeStyle = "#ff6a2b"; c.lineWidth = 3.5 * s; l([-15, 48], [-15, 20], [8, 20]);
    } else {
      const k = typ === "bieg" ? 17 : 12; l([0, 34], [w * k * .7 + 3, 18], [w * k, w < 0 ? 5 : 0]); l([0, 34], [-w * k * .7 + 3, 18], [-w * k, w > 0 ? 5 : 0]); l([0, 34], [3, 60]); l([2, 56], [-w * 9 + 4, 45], [-w * 11 + 10, 38]); l([2, 56], [w * 9, 45], [w * 11 + 5, 37]); glowa(5, 73);
      c.fillStyle = "#ff6a2b"; c.beginPath(); ramka(c, ...p(-13, 59), 12 * s, 20 * s, 4 * s); c.fill();
    }
    c.restore();
  }
  // km: gdzie jesteśmy, f: czas w sekundach, znak: {n, km} następny przystanek
  function rysuj(cv, { km, f = 0, idzie = false, typ = "spacer", znak = null, szer, wys }) {
    const g = devicePixelRatio || 1, W = szer || cv.clientWidth, H = wys || cv.clientHeight; if (!W) return;
    if (cv.width !== Math.round(W * g)) cv.width = Math.round(W * g); if (cv.height !== Math.round(H * g)) cv.height = Math.round(H * g);
    const c = cv.getContext("2d"), K = kraina(km), X = km * 260, gr = H * .8; c.setTransform(g, 0, 0, g, 0, 0);
    const h = new Date().getHours(), noc = h < 6 || h >= 20, n = c.createLinearGradient(0, 0, 0, gr); (noc ? ["#0b1020", "#1c2440"] : h < 9 || h > 16 ? ["#3a2440", "#e8703a"] : ["#1d5a8c", "#8fc3dc"]).forEach((k, i) => n.addColorStop(i, k)); c.fillStyle = n; c.fillRect(0, 0, W, H);
    if (noc) { c.fillStyle = "#fff"; for (let i = 0; i < 34; i++) c.fillRect(los(i) * W, los(i + 60) * gr * .6, 1.6, 1.6); }
    c.fillStyle = noc ? "#f4f1de" : "#ffd98a"; c.beginPath(); c.arc(W * .8, H * .2, noc ? 13 : 19, 0, 7); c.fill();
    const pasmo = (pr, baza, amp, kol, ostre) => { const y = (x) => { const q = x + X * pr; return baza - amp * (ostre ? .25 + .55 * zab(q, 170) + .2 * zab(q + 40, 61) : .5 + .5 * szum(q * 1.4)); };
      c.beginPath(); c.moveTo(-5, H); for (let x = -5; x <= W + 5; x += 4) c.lineTo(x, y(x)); c.lineTo(W + 5, H); c.fillStyle = kol; c.fill(); c.beginPath(); for (let x = -5; x <= W + 5; x += 4) x < 0 ? c.moveTo(x, y(x)) : c.lineTo(x, y(x)); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.8; c.stroke(); return y; };
    // rzeczy stojące co pewien odstęp
    const co = (pr, d, rys) => { const a = X * pr; for (let i = Math.floor((a - 60) / d); i * d - a < W + 60; i++) rys(i * d + los(i) * d * .6 - a, los(i + 9), i); };
    const drzewo = (x, y, s) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 6 * s); c.moveTo(x - 10 * s, y - 6 * s); c.lineTo(x, y - 38 * s); c.lineTo(x + 10 * s, y - 6 * s); c.closePath(); c.fillStyle = "#14261c"; c.fill(); c.stroke(); };
    const dom = (x, y, s, i) => { const w = 24 * s, v = (22 + los(i) * 30) * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - v); c.lineTo(x + w / 2, y - v - 12 * s); c.lineTo(x + w, y - v); c.lineTo(x + w, y); c.closePath(); c.fillStyle = "#1a1d24"; c.fill(); c.stroke(); c.fillStyle = "#ffc46b"; c.fillRect(x + w * .3, y - v * .7, 5 * s, 6 * s); };
    if (K === "gory") { pasmo(.02, gr, H * .5, "#232a3a", 1); pasmo(.06, gr, H * .3, "#171c28", 1); }
    else if (K === "morze") { const y0 = gr - H * .2; c.fillStyle = "#123a52"; c.fillRect(0, y0, W, H); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.6; for (let j = 0; j < 4; j++) { c.beginPath(); for (let x = 0; x <= W; x += 5) { const y = y0 + j * H * .045 + Math.sin((x + X * .1 * (j + 1)) * .05 + f * 1.5 + j) * 2.5; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }
    else { pasmo(.02, gr - H * .04, H * (K === "wzgorza" ? .34 : .16), "#202a33"); if (K === "jeziora") { c.fillStyle = "#1c4c66"; c.beginPath(); c.ellipse(W * .45, gr - 8, W * .42, 11, 0, 0, 7); c.fill(); c.stroke(); } }
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.8;
    if (K === "miasto") co(.35, 34, (x, l, i) => dom(x, gr, .8 + l * .5, i)); else if (K === "las") co(.35, 26, (x, l) => drzewo(x, gr, 1 + l * .7)); else if (K === "pola") { co(.35, 190, (x, l, i) => (i % 2 ? dom(x, gr, .7, i) : drzewo(x, gr, .9))); co(.35, 15, (x, l) => { c.strokeStyle = "#e9b949"; c.beginPath(); c.moveTo(x, gr); c.lineTo(x + 2, gr - 8 - l * 5); c.stroke(); c.strokeStyle = "rgba(255,255,255,.85)"; }); } else if (K !== "morze") co(.35, 120, (x, l) => drzewo(x, gr, .8 + l * .6));
    c.fillStyle = K === "morze" ? "#5a4a33" : "#0e0f11"; c.fillRect(0, gr, W, H); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, gr); c.lineTo(W, gr); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.35)"; co(1, 90, (x) => { c.beginPath(); c.moveTo(x, gr + 13); c.lineTo(x + 26, gr + 13); c.stroke(); });
    if (znak) { const x = W * .36 + Math.max(0, znak.km - km) * 260 + 64; if (x < W + 90) { c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, gr); c.lineTo(x, gr - 62); c.stroke(); c.font = "700 14px system-ui,sans-serif"; const w = c.measureText(znak.n).width + 18; c.fillStyle = "#1d7a45"; c.beginPath(); ramka(c, x - w / 2, gr - 88, w, 28, 5); c.fill(); c.stroke(); c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(znak.n, x, gr - 69); c.textAlign = "left"; } }
    postac(c, W * .36, gr - 1, H / 235, f, typ, idzie);
  }
  return { rysuj };
})();
