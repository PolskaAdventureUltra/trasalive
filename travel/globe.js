"use strict";
// Globus 3D z kropek (canvas, bez bibliotek): obrót automatyczny, przeciąganie palcem/myszką, loty z Warszawy.
(() => {
  const cv = document.getElementById("globe");
  if (!cv || typeof LAND === "undefined") return;
  const ctx = cv.getContext("2d");
  const D = Math.PI / 180;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vec = (lat, lon) => [Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.sin(lon * D)];
  const pts = [];
  for (let i = 0; i < LAND.length; i += 2) pts.push(vec(LAND[i] / 10, LAND[i + 1] / 10));

  const HOME = vec(52.23, 21.01); // Warszawa
  const CITIES = [[48.86, 2.35], [40.71, -74.0], [-22.9, -43.2], [-33.9, 18.4], [35.68, 139.69], [39.9, 116.4], [-33.87, 151.2], [25.2, 55.27], [64.15, -21.94], [13.75, 100.5]].map(([a, b]) => vec(a, b));
  const ARCS = CITIES.map((c, i) => ({ to: c, phase: i / CITIES.length, speed: 0.12 + (i % 3) * 0.03 }));

  let rot = -78 * D, tilt = -0.42, vel = 0, drag = null, w = 0, h = 0, dpr = 1, last = performance.now();

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
  }
  function proj(p, r, cx, cy, lift = 1) {
    const ca = Math.cos(rot), sa = Math.sin(rot), cb = Math.cos(tilt), sb = Math.sin(tilt);
    const x1 = p[0] * ca + p[2] * sa, z1 = -p[0] * sa + p[2] * ca;
    const y2 = p[1] * cb - z1 * sb, z2 = p[1] * sb + z1 * cb;
    return [cx + x1 * r * lift, cy - y2 * r * lift, z2];
  }
  function slerp(a, b, t) {
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), om = Math.acos(dot), so = Math.sin(om) || 1;
    const k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!drag) { rot -= (still ? 0 : 0.18) * dt + vel; vel *= 0.94; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const r = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2;

    // poświata atmosfery
    let g = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.36);
    g.addColorStop(0, "rgba(94,211,255,.35)"); g.addColorStop(1, "rgba(94,211,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.36, 0, 7); ctx.fill();
    // kula
    g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, "#1c4f86"); g.addColorStop(0.7, "#0b2550"); g.addColorStop(1, "#071634");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();

    // lądy z kropek
    for (const p of pts) {
      const [x, y, z] = proj(p, r, cx, cy);
      if (z <= 0) continue;
      const s = 0.55 + z * 1.05;
      ctx.fillStyle = `rgba(${150 + z * 105 | 0},${225 + z * 30 | 0},255,${0.25 + z * 0.75})`;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }

    // loty
    const t0 = now / 1000;
    for (const a of ARCS) {
      const p = (t0 * a.speed + a.phase) % 1;
      const N = 48; let prev = null;
      for (let i = 0; i <= N; i++) {
        const t = i / N, q = slerp(HOME, a.to, t), lift = 1 + 0.22 * Math.sin(Math.PI * t);
        const s = proj(q, r, cx, cy, lift);
        if (prev && s[2] > -0.15 && prev[2] > -0.15) {
          const head = t <= p && t > p - 0.28 ? 1 - (p - t) / 0.28 : 0;
          ctx.strokeStyle = head ? `rgba(255,160,100,${0.35 + head * 0.65})` : "rgba(255,160,100,.14)";
          ctx.lineWidth = head ? 1.2 + head * 1.6 : 1;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(s[0], s[1]); ctx.stroke();
        }
        prev = s;
      }
    }
    // miasta
    const pulse = (t0 % 2) / 2;
    for (const c of [HOME, ...CITIES]) {
      const [x, y, z] = proj(c, r, cx, cy); if (z <= 0) continue;
      const home = c === HOME;
      ctx.fillStyle = home ? "#ff7a45" : "#ffd2b8";
      ctx.beginPath(); ctx.arc(x, y, home ? 3.4 : 2.2, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(255,122,69,${(1 - pulse) * (home ? 0.9 : 0.5)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 3 + pulse * (home ? 14 : 8), 0, 7); ctx.stroke();
    }
    // odblask
    g = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.5, 0, cx - r * 0.45, cy - r * 0.5, r * 0.9);
    g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();

    if (cv.offsetParent !== null && !document.hidden) requestAnimationFrame(frame);
    else waiting = true;
  }
  let waiting = false;
  const wake = () => { if (waiting && cv.offsetParent !== null && !document.hidden) { waiting = false; last = performance.now(); requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", wake);
  setInterval(wake, 800);

  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / w * 3, dy = (e.clientY - drag.y) / h * 2;
    rot -= dx; vel = dx * 0.25; tilt = Math.max(-1.1, Math.min(0.6, tilt + dy));
    drag = { x: e.clientX, y: e.clientY };
  });
  const end = () => { drag = null; };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);

  new ResizeObserver(size).observe(cv);
  size(); requestAnimationFrame(frame);
})();
