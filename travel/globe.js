"use strict";
// Globus 3D: prawdziwa Ziemia jak z kosmosu (WebGL2: zdjęcia satelitarne NASA, światła miast nocą,
// chmury, odblask słońca na oceanach, atmosfera, dzień i noc wg prawdziwej godziny) + loty z Warszawy na wierzchu (canvas 2D).
// Bez WebGL2 albo zanim wczytają się zdjęcia – zapasowy globus z kropek (land.js).
(() => {
  const top = document.getElementById("globe");
  if (!top) return;
  const D = Math.PI / 180;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vec = (lat, lon) => [Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.sin(lon * D)];

  // opakowanie: pod spodem Ziemia (WebGL), na wierzchu loty i obsługa palca/myszy
  const wrap = document.createElement("div");
  wrap.className = top.className + " globe-wrap";
  top.className = "globe-top";
  top.replaceWith(wrap);
  const earthCv = document.createElement("canvas");
  earthCv.className = "globe-earth";
  earthCv.setAttribute("aria-hidden", "true");
  wrap.append(earthCv, top);
  const ctx = top.getContext("2d");

  const pts = [];
  if (typeof LAND !== "undefined") for (let i = 0; i < LAND.length; i += 2) pts.push(vec(LAND[i] / 10, LAND[i + 1] / 10));

  const HOME = vec(52.23, 21.01); // Warszawa
  const CITIES = [[48.86, 2.35], [40.71, -74.0], [-22.9, -43.2], [-33.9, 18.4], [35.68, 139.69], [39.9, 116.4], [-33.87, 151.2], [25.2, 55.27], [64.15, -21.94], [13.75, 100.5]].map(([a, b]) => vec(a, b));
  const ARCS = CITIES.map((c, i) => ({ to: c, phase: i / CITIES.length, speed: 0.12 + (i % 3) * 0.03 }));

  let rot = -78 * D, tilt = -0.42, vel = 0, drag = null, w = 0, h = 0, dpr = 1, last = performance.now(), t0 = 0;
  const R = 0.36; // promień kuli względem mniejszego boku

  // Prawdziwy dzień i noc: punkt podsłoneczny z aktualnej daty i godziny UTC
  // (deklinacja Słońca + równanie czasu; dokładność ~1°, wystarczy do widoku).
  let sunCache = null, sunAt = 0;
  function sunWorld() {
    const ms = Date.now();
    if (sunCache && ms - sunAt < 30000) return sunCache;
    const d = new Date(ms);
    const doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
    const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10));
    const B = 2 * Math.PI * (doy - 81) / 364;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // minuty
    const utcH = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
    let lon = -15 * (utcH - 12 + eot / 60);
    lon = ((lon + 540) % 360) - 180;
    sunAt = ms; sunCache = vec(decl, lon);
    return sunCache;
  }

  // ---------- Ziemia w WebGL2 ----------
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uDay, uMix; uniform vec2 uRes; uniform float uR, uRot, uTilt, uTime; uniform vec3 uSun;
out vec4 o;
const float PI = 3.14159265;
// uSun = kierunek do Słońca w układzie widoku, liczony z prawdziwej godziny (UTC) i pory roku
vec4 tex(sampler2D s, vec2 uv, vec2 uvB){
  // szew na 180°: pochodne z drugiej (przesuniętej) współrzędnej, żeby nie było kreski
  vec2 dx = dFdx(uv), dy = dFdy(uv), dxB = dFdx(uvB), dyB = dFdy(uvB);
  if (abs(dxB.x) < abs(dx.x)) dx.x = dxB.x;
  if (abs(dyB.x) < abs(dy.x)) dy.x = dyB.x;
  return textureGrad(s, uv, dx, dy);
}
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uR;
  float d2 = dot(p, p), d = sqrt(d2);
  float aa = 1.5 / uR;
  vec3 col = vec3(0.0); float alpha = 0.0;
  // poświata atmosfery wokół kuli (mocniejsza od strony słońca)
  if (d > 1.0 - aa) {
    float sl = length(uSun.xy);
    float side = 0.55 + 0.45 * (sl > 0.001 ? dot(normalize(p), uSun.xy / sl) : uSun.z);
    float g = exp(-(d - 1.0) * 16.0) * side;
    col = vec3(0.32, 0.62, 1.0) * g; alpha = g * 0.9;
  }
  if (d < 1.0) {
    vec3 n = vec3(p, sqrt(1.0 - d2));
    // z widoku do współrzędnych Ziemi (odwrotność obrotu z canvasu 2D)
    float cb = cos(uTilt), sb = sin(uTilt), ca = cos(uRot), sa = sin(uRot);
    float z1 = -n.y * sb + n.z * cb;
    vec3 wp = vec3(n.x * ca - z1 * sa, n.y * cb + n.z * sb, n.x * sa + z1 * ca);
    float lat = asin(clamp(wp.y, -1.0, 1.0)), lon = atan(wp.z, wp.x);
    vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
    vec2 uvB = vec2(fract(uv.x + 0.5), uv.y);
    vec3 day = tex(uDay, uv, uvB).rgb;
    vec3 m = tex(uMix, uv, uvB).rgb;
    vec2 cuv = vec2(fract(uv.x - uTime * 0.0025), uv.y); // chmury płyną powoli
    float cloud = tex(uMix, cuv, vec2(fract(cuv.x + 0.5), cuv.y)).g;
    float cloudSh = tex(uMix, cuv + vec2(0.0015, -0.0015), vec2(fract(cuv.x + 0.5015), cuv.y - 0.0015)).g;

    float ndl = dot(n, uSun);
    float lit = smoothstep(-0.10, 0.22, ndl);
    float lamb = max(ndl, 0.0);
    // dzień: zdjęcie + lekko głębsze oceany, cień chmur
    vec3 surf = pow(day, vec3(1.08)) * mix(1.0, 0.82, m.b);
    surf *= 1.0 - cloudSh * 0.35;
    vec3 dayCol = surf * (0.12 + 1.05 * lamb);
    // odblask słońca na wodzie
    vec3 refl = reflect(-uSun, n);
    float spec = pow(max(refl.z, 0.0), 38.0) * m.b * (1.0 - cloud);
    dayCol += vec3(1.0, 0.92, 0.78) * spec * 0.55;
    // chmury
    dayCol = mix(dayCol, vec3(1.0) * (0.10 + 0.95 * lamb), cloud * 0.92);
    // noc: światła miast
    vec3 nightCol = vec3(1.0, 0.74, 0.42) * pow(m.r, 1.3) * 1.5 * (1.0 - cloud * 0.75) + vec3(0.004, 0.008, 0.02);
    vec3 c = mix(nightCol, dayCol, lit);
    // zachód słońca na granicy dnia i nocy
    float dusk = exp(-pow(ndl / 0.12, 2.0));
    c += vec3(0.45, 0.16, 0.04) * dusk * 0.35 * (0.4 + cloud);
    // atmosfera na brzegu kuli
    float fres = pow(1.0 - n.z, 2.6);
    c = mix(c, vec3(0.38, 0.65, 1.0) * (0.15 + lit), fres * (0.25 + 0.55 * lit));
    float edge = smoothstep(1.0, 1.0 - aa, d);
    col = mix(col, c, edge); alpha = mix(alpha, 1.0, edge);
  }
  o = vec4(col * 1.0, clamp(alpha, 0.0, 1.0)); // premultiplied
}`;

  let gl = null, prog = null, U = {}, earthReady = false;
  try {
    gl = earthCv.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
  } catch (_) { gl = null; }
  if (gl) {
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "a");
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const k of ["uDay", "uMix", "uRes", "uR", "uRot", "uTilt", "uTime", "uSun"]) U[k] = gl.getUniformLocation(prog, k);
      gl.uniform1i(U.uDay, 0); gl.uniform1i(U.uMix, 1);
      const load = (src, unit) => new Promise((ok, bad) => {
        const im = new Image();
        im.onload = () => {
          const t = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          const ani = gl.getExtension("EXT_texture_filter_anisotropic");
          if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 4);
          ok();
        };
        im.onerror = bad;
        im.src = src;
      });
      Promise.all([load("img/earth-day.jpg", 0), load("img/earth-mix.jpg", 1)])
        .then(() => { earthReady = true; wrap.classList.add("real"); })
        .catch(() => { gl = null; });
      earthCv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); earthReady = false; gl = null; });
    } catch (e) { console.warn("Globus WebGL:", e); gl = null; }
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = wrap.clientWidth; h = wrap.clientHeight;
    for (const c of [top, earthCv]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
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

  function drawEarth(r) {
    gl.viewport(0, 0, earthCv.width, earthCv.height);
    gl.uniform2f(U.uRes, earthCv.width, earthCv.height);
    gl.uniform1f(U.uR, r * dpr); gl.uniform1f(U.uRot, rot); gl.uniform1f(U.uTilt, tilt); gl.uniform1f(U.uTime, t0);
    const sv = proj(sunWorld(), 1, 0, 0);
    gl.uniform3f(U.uSun, sv[0], -sv[1], sv[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function drawDots(r, cx, cy) { // zapasowy globus z kropek
    let g = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.36);
    g.addColorStop(0, "rgba(94,211,255,.35)"); g.addColorStop(1, "rgba(94,211,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.36, 0, 7); ctx.fill();
    g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, "#1c4f86"); g.addColorStop(0.7, "#0b2550"); g.addColorStop(1, "#071634");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    for (const p of pts) {
      const [x, y, z] = proj(p, r, cx, cy);
      if (z <= 0) continue;
      const s = 0.55 + z * 1.05;
      ctx.fillStyle = `rgba(${150 + z * 105 | 0},${225 + z * 30 | 0},255,${0.25 + z * 0.75})`;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t0 = now / 1000;
    if (!drag) { rot -= (still ? 0 : 0.12) * dt + vel; vel *= 0.94; }
    const r = Math.min(w, h) * R, cx = w / 2, cy = h / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const real = gl && earthReady;
    if (real) drawEarth(r); else drawDots(r, cx, cy);

    // loty (na prawdziwej Ziemi – jaśniejsze, cieńsze, z poświatą)
    for (const a of ARCS) {
      const p = (t0 * a.speed + a.phase) % 1;
      const N = 48; let prev = null;
      for (let i = 0; i <= N; i++) {
        const t = i / N, q = slerp(HOME, a.to, t), lift = 1 + 0.22 * Math.sin(Math.PI * t);
        const s = proj(q, r, cx, cy, lift);
        if (prev && s[2] > -0.15 && prev[2] > -0.15) {
          const head = t <= p && t > p - 0.28 ? 1 - (p - t) / 0.28 : 0;
          ctx.strokeStyle = head ? `rgba(255,${real ? 196 : 160},${real ? 130 : 100},${0.35 + head * 0.65})` : `rgba(255,200,150,${real ? 0.22 : 0.14})`;
          ctx.lineWidth = head ? 1.1 + head * 1.5 : 0.8;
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
      ctx.fillStyle = home ? "#ff7a45" : "#ffe2cf";
      ctx.beginPath(); ctx.arc(x, y, home ? 3.2 : 1.9, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(255,122,69,${(1 - pulse) * (home ? 0.9 : 0.5)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 3 + pulse * (home ? 14 : 8), 0, 7); ctx.stroke();
    }
    if (!real) { // odblask tylko na kropkach
      const g = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.5, 0, cx - r * 0.45, cy - r * 0.5, r * 0.9);
      g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    }

    if (wrap.offsetParent !== null && !document.hidden) requestAnimationFrame(frame);
    else waiting = true;
  }
  let waiting = false;
  const wake = () => { if (waiting && wrap.offsetParent !== null && !document.hidden) { waiting = false; last = performance.now(); requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", wake);
  setInterval(wake, 800);

  top.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; top.setPointerCapture(e.pointerId); });
  top.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / w * 3, dy = (e.clientY - drag.y) / h * 2;
    rot -= dx; vel = dx * 0.25; tilt = Math.max(-1.1, Math.min(0.6, tilt + dy));
    drag = { x: e.clientX, y: e.clientY };
  });
  const end = () => { drag = null; };
  top.addEventListener("pointerup", end); top.addEventListener("pointercancel", end);

  new ResizeObserver(size).observe(wrap);
  size(); requestAnimationFrame(frame);
})();
