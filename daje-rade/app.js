"use strict";
// © 2026 Polska Adventure Ultra / TrasaLive. Wszelkie prawa zastrzeżone.
// Daję radę – PAU 0.1. Wszystkie wpisy tylko w localStorage tego urządzenia, nic nie jest wysyłane.
const KLUCZ = "pau-dajerade", $ = (i) => document.getElementById(i), DZIEN = 864e5;
const esc = (s) => String(s).replace(/[&<>"']/g, (z) => `&#${z.charCodeAt(0)};`);
const pusty = () => ({ forma: "", cele: [], akt: null });
let D = pusty(), szkic = null, ruch = null;
try { const d = JSON.parse(localStorage.getItem(KLUCZ)); if (d && Array.isArray(d.cele)) D = { ...pusty(), ...d }; } catch { /* uszkodzony zapis: zaczynamy od nowa */ }
// Poprawione teksty wyzwań: podmieniamy je też w celach zaczętych wcześniej
const POPRAWKI = { "Wyrzuć 5 niepotrzebnych rzeczy": "Odłóż 5 rzeczy na swoje miejsce" };
for (const c of D.cele) for (const k of c.kroki) if (Object.keys(POPRAWKI).includes(k.t)) k.t = POPRAWKI[k.t];
let infoT;
const info = (t) => { $("info").textContent = t; $("info").className = "jest"; clearTimeout(infoT); infoT = setTimeout(() => { $("info").className = ""; }, 3200); };
const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(D)); } catch { info("Nie udało się zapisać. Sprawdź wolne miejsce w telefonie."); } };
const noweId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const zrob = (c) => c.kroki.filter((k) => k.z).length;
const wTrakcie = () => D.cele.filter((c) => !c.szczyt), cel = () => wTrakcie().find((c) => c.id === D.akt) || wTrakcie()[0];
const RADA = () => ({ m: "Dałem radę!", k: "Dałam radę!" }[D.forma] || "Daję radę!");
const tenSamDzien = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const odmiana = (n, jeden, kilka, wiele) => n === 1 ? jeden : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? kilka : wiele;
const ileKrokow = (n) => `${n}\u00a0${odmiana(n, "krok", "kroki", "kroków")}`;
const niepokoi = (teksty) => teksty.some((t) => ALARM.test(t));
const idz = (h) => { if (location.hash === "#" + h) rysuj(); else location.hash = h; };
const spokojnie = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- góra: schody z jednej linii, po których wspina się Kreska ----------
const mixK = (a, b, u) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join()})`;
const NIEBO = [[[20, 24, 44], [38, 44, 78]], [[70, 48, 96], [214, 110, 70]], [[30, 104, 176], [120, 180, 222]]]; // noc, świt, dzień
const niebo = (u, i) => u < .6 ? mixK(NIEBO[0][i], NIEBO[1][i], u / .6) : mixK(NIEBO[1][i], NIEBO[2][i], (u - .6) / .4);

function malujGore(cv, c, poz, t, poza) {
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(3, devicePixelRatio || 1);
  if (!W) return;
  if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const g = cv.getContext("2d"), n = c.kroki.length, u = Math.min(1, poz / n), s = .3;
  g.setTransform(d, 0, 0, d, 0, 0);
  // niebo: im wyżej, tym jaśniej
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, niebo(u, 0)); gr.addColorStop(1, niebo(u, 1)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fffdf6";
  for (let i = 0; i < 34; i++) { const a = Math.max(0, 1 - u * 1.7) * (.45 + .4 * Math.sin(t * 1.5 + i * 2)); if (a > .02) { g.globalAlpha = a; g.fillRect((i * 97.3) % W, (i * 53.7) % (H * .6), 2, 2); } }
  g.globalAlpha = 1;
  const sy = H * (.95 - .75 * u), sx = W * .16, kolo = (r, k) => { g.fillStyle = k; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); };
  kolo(38, "rgba(255,200,61,.25)"); kolo(22, "#ffc83d");
  // świat (y w górę): stopień i ma wysokość i*dy, szczyt jest szerszy, bo stoi na nim flaga
  const dx = Math.max(52, (W - 200) / n), dy = Math.max(16, Math.min(34, (H - 200) / n)), X0 = 74;
  const srodek = (i) => X0 + i * dx + (i >= n ? 6 : 0), krawedz = (i) => X0 + (i - .5) * dx, szczytX = srodek(n);
  const a = Math.floor(poz), f = poz - a, e = f * f * (3 - 2 * f);
  const kx = srodek(a) + (srodek(Math.min(n, a + 1)) - srodek(a)) * e, ky = (a + e) * dy + 30 * Math.sin(Math.PI * f);
  const szer = szczytX + 116, ox = Math.max(0, Math.min(szer - W, kx - W * .4));
  const dolem = H - 46, wys = n * dy + 150, oy = Math.max(0, Math.min(wys - dolem, ky - H * .3));
  const na = (p) => [p[0] - ox, dolem - p[1] + oy];
  const P = [];
  for (let i = 0; i <= n; i++) P.push([i ? krawedz(i) : -900, i * dy], [i < n ? krawedz(i + 1) : szczytX + 100, i * dy]);
  P.push([szczytX + 138, -60], [szczytX + 900, -60]);
  // wnętrze góry
  g.beginPath(); P.forEach((p) => g.lineTo(...na(p))); g.lineTo(W + 900, H + 900); g.lineTo(-900, H + 900); g.closePath(); g.fillStyle = "rgba(14,18,34,.62)"; g.fill();
  // linia przed Kreską i za Kreską; przy skoku ciągnie się jak guma
  const q = Kreska.poza(poza), lx = kx + (q.st[0] - 17) * s, px = kx + (q.st[1] + 36) * s;
  const lewo = P.filter((p) => p[0] < lx && p[1] <= (a + .5) * dy && p[1] >= 0).map(na), prawo = P.filter((p) => p[0] > px && (p[1] > (a - .5) * dy || p[0] > szczytX + 90)).map(na);
  if (f) { const odbicie = [srodek(a) - 12, a * dy]; if (odbicie[0] < lx) lewo.splice(P.filter((p) => p[0] < odbicie[0] && p[1] <= a * dy && p[1] >= 0).length, 0, na(odbicie)); }
  // flaga na szczycie
  const fl = na([szczytX + 62, n * dy]); g.strokeStyle = "#fffdf6"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(...fl); g.lineTo(fl[0], fl[1] - 88); g.stroke();
  const pas = (y, kol) => {
    const fala = (i) => 2.4 * Math.sin(t * 4 - i * .7) * i / 10; g.beginPath();
    for (let i = 0; i <= 10; i++) g.lineTo(fl[0] + 1.5 + i * 4.4, fl[1] - 86 + y + fala(i));
    for (let i = 10; i >= 0; i--) g.lineTo(fl[0] + 1.5 + i * 4.4, fl[1] - 72 + y + fala(i));
    g.closePath(); g.fillStyle = kol; g.fill();
  };
  pas(0, "#fffdf6"); pas(14, "#e5172f");
  const nogi = na([kx, ky]);
  Kreska.rysuj(g, poza, { na: (p) => [nogi[0] + p[0] * s, nogi[1] - p[1] * s], s, gr: 4, lewo, prawo, tlo: niebo(u, 0), cien: "#e5172f" });
  // graffiti na skale
  if (poz >= n) {
    g.save(); g.translate(W / 2, H - 22); g.rotate(-.04); g.textAlign = "center"; g.lineJoin = "round"; g.font = "46px Barlow";
    const tx = RADA().toUpperCase(); g.lineWidth = 9; g.strokeStyle = "#e5172f"; g.strokeText(tx, 0, 6); g.fillStyle = "#ffc83d"; g.fillText(tx, 0, 6); g.restore();
  }
}
let klatka = 0;
function animuj(c) {
  const cv = $("gora"), start = performance.now(), n = c.kroki.length, { stoi, macha, sunie, radosc } = Kreska.pozy;
  const r = (teraz) => {
    if (!cv.isConnected) return;
    const t = (teraz - start) / 1000, z = zrob(c); let p = z, poza = stoi(t + 1);
    if (spokojnie) { malujGore(cv, c, z, 1, z >= n ? radosc(0) : stoi(1)); return; }
    if (ruch) { const v = Math.min(1, (teraz - ruch.od) / 1000); p = ruch.z + (z - ruch.z) * v; poza = v < 1 ? sunie(t) : radosc(t); if (teraz - ruch.od > 3200) ruch = null; }
    else if (z >= n) poza = radosc(t);
    else if (!z && t < 2.5) poza = macha(t);
    malujGore(cv, c, p, t, poza); klatka = requestAnimationFrame(r);
  };
  document.fonts.load("40px Barlow").catch(() => 0).then(() => { if (cv.isConnected) { cancelAnimationFrame(klatka); klatka = requestAnimationFrame(r); } });
}
const plotno = (h, opis) => `<canvas id="gora" style="height:${h}px" role="img" aria-label="${esc(opis)}"></canvas>`;

// ---------- ekrany ----------
const wiersz = (t, nr) => `<li><span class="nr">${nr}</span><input type="text" maxlength="140" aria-label="Krok ${nr}" value="${esc(t)}"><button data-a="minus" aria-label="Usuń krok ${nr}">✕</button></li>`;
const edytor = (kroki, od = 0) => `<ol class="lista" id="edytor" data-od="${od}">${kroki.map((t, i) => wiersz(t, od + i + 1)).join("")}</ol><button class="obrys" data-a="dodaj">+ Dodaj krok</button>`;
const pozycja = (a, i, e, n, o) => `<button class="poz" data-a="${a}" data-id="${i}"><span>${e}</span><span><b>${esc(n)}</b><span class="szary male">${o}</span></span></button>`;

const E = {
  szlak() {
    const c = cel();
    if (!c) return `${plotno(240, "Kreska macha na powitanie")}<h1>Jaka góra jest przed Tobą?</h1><p class="szary">Wpisz trudność albo cel. Podzielimy go na małe kroki, a Kreska pójdzie z Tobą na szczyt.</p>
      <button class="duzy" data-a="nowy">Zaczynam!</button><button class="obrys caly" data-a="idz" data-id="wyzwania">Wybiorę gotowe wyzwanie</button><p class="szary male">Bez konta i bez opłat. Twoje wpisy zostają tylko w tym telefonie.</p>`;
    const z = zrob(c), n = c.kroki.length, k = c.kroki.find((x) => !x.z), ostatnio = Math.max(c.od, ...c.kroki.map((x) => x.z || 0));
    const przerwa = Date.now() - ostatnio > 3 * DZIEN, dosc = c.dzienne && z && tenSamDzien(ostatnio, Date.now()) && !c.dalej, inne = wTrakcie().filter((x) => x !== c);
    return `${przerwa ? `<div class="karta"><b>Dobrze, że wracasz!</b> Wszystko czeka tam, gdzie było. Wystarczy jeden mały krok.</div>` : ""}<h1>${esc(c.n)}</h1>${plotno(300, `Kreska na górze: ${z} z ${n} kroków`)}
      <div class="karta">${dosc ? `<div class="szary">Krok ${z} z ${n} zrobiony</div><div class="krok">Na dziś wystarczy. Następny krok jutro!</div><button class="obrys caly" data-a="dalej">Mam siłę, idę dalej</button>`
      : `<div class="szary">Krok ${z + 1} z ${n}</div><div class="krok">${esc(k.t)}</div><button class="duzy" data-a="zrobione">${RADA()}</button>`}
      <div class="rzad">${dosc ? "" : `<button class="obrys" data-a="mniejszy">Za duży? Podziel</button>`}<button class="obrys" data-a="idz" data-id="kroki">Wszystkie kroki</button></div>${z ? `<button class="link male" data-a="cofnij">Cofnij ostatni krok</button>` : ""}</div>
      ${inne.length ? `<h2>Inne Twoje góry</h2>${inne.map((x) => pozycja("wybierz", x.id, x.e, x.n, `${zrob(x)} z ${x.kroki.length}`)).join("")}` : ""}
      <button class="obrys caly" data-a="nowy">+ Nowy cel</button>`;
  },
  nowy() {
    szkic ||= { n: "", kat: "", kroki: [] }; const k = KATEGORIE.find((x) => x.id === szkic.kat);
    return `<h1>Nowa góra</h1><label for="cel">Moja trudność albo mój cel</label><input type="text" id="cel" maxlength="80" autocomplete="off" value="${esc(szkic.n)}" placeholder="${esc(k ? k.p : "np. poprawić matematykę")}">
      <div class="etyk">O co chodzi?</div><div class="siatka">${KATEGORIE.map((x) => `<button data-a="kat" data-id="${x.id}" aria-pressed="${x.id === szkic.kat}">${x.e} ${x.n}</button>`).join("")}</div>
      ${k ? `<h2>Małe kroki</h2><p class="szary male">Co możesz zrobić dziś w 5 minut? To jest pierwszy krok. Zmień przykłady po swojemu.</p>${edytor(szkic.kroki)}<button class="duzy" style="margin-top:16px" data-a="start">Ruszam w górę!</button>` : ""}`;
  },
  kroki() {
    const c = cel(); if (!c) return E.szlak();
    return `<h1>${esc(c.n)}</h1><ul class="lista">${c.kroki.filter((k) => k.z).map((k) => `<li class="zr"><span class="nr">✓</span><span>${esc(k.t)}</span></li>`).join("")}</ul><h2>Przed Tobą</h2>${edytor(c.kroki.filter((k) => !k.z).map((k) => k.t), zrob(c))}
      <button class="duzy" style="margin-top:16px" data-a="zapiszkroki">Zapisz</button><button class="link" data-a="usuncel">Usuń ten cel</button>`;
  },
  wyzwania: () => `<h1>Wyzwania</h1><p class="szary">Gotowe małe góry. Wybierz jedną i zacznij od razu.</p>${WYZWANIA.map((w) => pozycja("wyzwanie", w.id, w.e, w.n, `${w.o} · ${ileKrokow(w.k.length)}`)).join("")}`,
  szczyty() {
    const s = D.cele.filter((c) => c.szczyt).sort((a, b) => b.szczyt - a.szczyt), k = D.cele.reduce((x, c) => x + zrob(c), 0);
    if (!s.length) return `<h1>Zdobyte szczyty</h1><p>Tu pojawi się flaga z każdej zdobytej góry.${k ? ` Masz już za sobą ${ileKrokow(k)}. To się liczy!` : ""}</p><button class="duzy" data-a="${cel() ? "idz" : "nowy"}" data-id="szlak">${cel() ? "Idę dalej" : "Zaczynam!"}</button>`;
    return `<h1>Zdobyte szczyty</h1><p class="szary">Za Tobą ${s.length} ${odmiana(s.length, "szczyt", "szczyty", "szczytów")} i ${ileKrokow(k)}.</p>${s.map((c) => pozycja("pokaz", c.id, "🚩", c.n, new Date(c.szczyt).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" }))).join("")}`;
  },
  szczyt(i) {
    const c = D.cele.find((x) => x.id === i && x.szczyt); if (!c) return E.szczyty();
    return `${plotno(360, "Kreska na szczycie przy fladze")}<h1>Szczyt zdobyty!</h1><p><b>${esc(c.n)}</b>: ${ileKrokow(c.kroki.length)} za Tobą. To Twoja zasługa.</p>
      <button class="duzy" data-a="nowy">Następna góra</button><div class="rzad">${navigator.share ? `<button class="obrys" data-a="udostepnij" data-id="${c.id}">Pochwal się</button>` : ""}<button class="obrys" data-a="idz" data-id="szczyty">Moje szczyty</button></div>`;
  },
  pomoc: (alarm) => `<h1>${alarm ? "To brzmi poważnie" : "Nie musisz dźwigać tego w pojedynkę"}</h1><p>${alarm ? "Z czymś takim nikt nie powinien zostawać w pojedynkę. Porozmawiaj teraz z kimś, kto umie pomóc." : "Proszenie o pomoc to też krok, i to odważny. Powiedz o tym komuś, komu ufasz, albo zadzwoń."}</p>
    ${TELEFONY.map((x) => `<a class="tel" href="tel:${x.t.replace(/ /g, "")}"><strong>${x.t}</strong><b>${x.n}</b><span class="szary male">${x.o}</span></a>`).join("")}${alarm ? `<button class="link" data-a="mimo">Wróć do mojego celu</button>` : ""}<p class="szary male">Ta aplikacja nie zastępuje lekarza ani psychologa.</p>`,
  wiecej: () => `<h1>Więcej</h1><div class="etyk">Co ma być na dużym przycisku?</div><div class="siatka">${[["m", "Dałem radę!"], ["k", "Dałam radę!"], ["", "Daję radę!"]].map(([f, n]) => `<button data-a="forma" data-id="${f}" aria-pressed="${D.forma === f}">${n}</button>`).join("")}</div>
    <div class="karta"><h2 style="margin-top:0">Twoje wpisy są tylko Twoje</h2><p>Wszystko zapisuje się w tym telefonie. Nie ma konta, reklam ani śledzenia. Jeśli wyczyścisz dane przeglądarki albo zmienisz telefon, wpisy znikną.</p><p>Dodaj aplikację do ekranu głównego (w menu przeglądarki), a na iPhonie koniecznie: Safari może usunąć wpisy ze strony, której nie odwiedzasz przez tydzień. Zrób to na początku, bo na iPhonie ikona ma osobne wpisy.</p><button class="obrys" data-a="kasuj">Usuń wszystkie wpisy</button></div>
    <div class="karta"><h2 style="margin-top:0">O aplikacji</h2><p>„Daję radę – PAU” jest bezpłatna. Tworzy ją Polska Adventure Ultra, bo każda duża góra to wiele małych kroków.</p><p class="szary male">Wersja 0.1 (próbna)</p></div>`,
};
const POWITANIE = { kroki: [{ t: "" }, { t: "" }, { t: "" }, { t: "" }] };
let ostatni = "";
function rysuj() {
  const [h, arg] = (location.hash.slice(1) || "szlak").split("/"), e = Object.keys(E).includes(h) ? h : "szlak"; cancelAnimationFrame(klatka);
  $("app").innerHTML = E[e](arg);
  const tab = { nowy: "szlak", kroki: "szlak", szczyt: "szczyty" }[e] || e;
  document.querySelectorAll(".dol a").forEach((a) => a.hash === "#" + tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if ($("gora")) animuj((e === "szczyt" && D.cele.find((c) => c.id === arg)) || cel() || POWITANIE);
  if (ostatni !== location.hash) scrollTo(0, 0);
  ostatni = location.hash;
}

// ---------- działania ----------
const numeruj = () => { const e = $("edytor"); [...e.children].forEach((l, i) => { const n = +e.dataset.od + i + 1; l.querySelector(".nr").textContent = n; l.querySelector("input").setAttribute("aria-label", "Krok " + n); l.querySelector("button").setAttribute("aria-label", "Usuń krok " + n); }); };
const zEdytora = () => [...document.querySelectorAll("#edytor input")].map((i) => i.value.trim()).filter(Boolean);
const zbierz = () => { if (szkic && $("cel")) { szkic.n = $("cel").value.trim(); if ($("edytor")) szkic.kroki = zEdytora(); } };
const dodajCel = (n, kroki, e, dzienne) => { const c = { id: noweId(), n, e, od: Date.now(), kroki: kroki.map((t) => ({ t })), ...(dzienne && { dzienne: 1 }) }; D.cele.push(c); D.akt = c.id; zapisz(); navigator.storage?.persist?.().catch(() => 0); ruch = null; idz("szlak"); };

const A = {
  idz: (b) => idz(b.dataset.id),
  nowy() { szkic = null; idz("nowy"); },
  kat(b) {
    zbierz(); const st = KATEGORIE.find((x) => x.id === szkic.kat), nietkniete = !szkic.kroki.length || (st && szkic.kroki.join("|") === st.k.join("|"));
    szkic.kat = b.dataset.id; if (nietkniete) szkic.kroki = [...KATEGORIE.find((x) => x.id === szkic.kat).k]; rysuj();
  },
  start() {
    zbierz(); if (!szkic.n) { $("cel").focus(); return info("Najpierw wpisz swój cel albo trudność."); }
    if (!szkic.kroki.length) return info("Dodaj chociaż jeden mały krok.");
    if (!szkic.ok && niepokoi([szkic.n, ...szkic.kroki])) return idz("pomoc/alarm");
    const s = szkic; szkic = null; dodajCel(s.n, s.kroki, KATEGORIE.find((x) => x.id === s.kat).e);
  },
  mimo() { if (szkic) { szkic.ok = 1; idz("nowy"); } else idz("szlak"); },
  wyzwanie(b) {
    const w = WYZWANIA.find((x) => x.id === b.dataset.id), jest = wTrakcie().find((c) => c.n === w.n);
    if (jest) { D.akt = jest.id; zapisz(); info("To wyzwanie już trwa. Idziemy dalej!"); return idz("szlak"); }
    dodajCel(w.n, w.k, w.e, w.dzienne);
  },
  wybierz(b) { D.akt = b.dataset.id; zapisz(); ruch = null; rysuj(); scrollTo(0, 0); },
  zrobione() {
    if (ruch && performance.now() - ruch.od < 900) return; // ochrona przed podwójnym dotknięciem
    const c = cel(), z = zrob(c); c.kroki.find((x) => !x.z).z = Date.now(); delete c.dalej; ruch = { z, od: performance.now() }; navigator.vibrate?.(40);
    if (z + 1 === c.kroki.length) { c.szczyt = Date.now(); D.akt = null; zapisz(); return idz("szczyt/" + c.id); }
    D.akt = c.id; zapisz(); rysuj(); scrollTo({ top: 0, behavior: spokojnie ? "auto" : "smooth" }); info(POCHWALY[(z + c.n.length) % POCHWALY.length]);
  },
  cofnij() { const z = cel().kroki.filter((x) => x.z); delete z[z.length - 1].z; ruch = null; zapisz(); rysuj(); },
  dalej() { cel().dalej = 1; zapisz(); rysuj(); },
  mniejszy() {
    const k = cel().kroki.find((x) => !x.z);
    document.querySelector(".krok").parentElement.innerHTML = `<div class="krok">${esc(k.t)}</div><label for="maly">Jaki kawałek zrobisz w 5 minut?</label><input type="text" id="maly" maxlength="140" autocomplete="off" placeholder="np. tylko otworzę zeszyt"><button class="duzy" style="margin-top:12px" data-a="dodajmaly">Najpierw to</button><button class="link" data-a="idz" data-id="szlak">Anuluj</button>`; $("maly").focus();
  },
  dodajmaly() {
    const t = $("maly").value.trim(), c = cel(); if (!t) return info("Wpisz mały kawałek.");
    if (c.kroki.length >= 60) return info("Ta góra ma już bardzo dużo kroków.");
    c.kroki.splice(c.kroki.findIndex((x) => !x.z), 0, { t }); zapisz(); if (niepokoi([t])) return idz("pomoc/alarm"); rysuj(); info("Teraz krok jest w sam raz.");
  },
  dodaj() { const e = $("edytor"); if (e.children.length >= 30) return info("30 kroków wystarczy na jedną górę."); e.insertAdjacentHTML("beforeend", wiersz("", 0)); numeruj(); e.lastElementChild.querySelector("input").focus(); },
  minus(b) { b.closest("li").remove(); numeruj(); },
  zapiszkroki() {
    const c = cel(), n = zEdytora(); if (!n.length) return info("Zostaw chociaż jeden krok przed sobą.");
    const nowe = n.filter((t) => !c.kroki.some((k) => k.t === t)); c.kroki = [...c.kroki.filter((k) => k.z), ...n.map((t) => ({ t }))]; zapisz(); idz(niepokoi(nowe) ? "pomoc/alarm" : "szlak");
  },
  usuncel() { if (!confirm("Usunąć ten cel razem z krokami?")) return; const c = cel(); D.cele = D.cele.filter((x) => x !== c); D.akt = null; zapisz(); idz("szlak"); },
  pokaz: (b) => idz("szczyt/" + b.dataset.id),
  udostepnij(b) { const c = D.cele.find((x) => x.id === b.dataset.id); navigator.share({ text: `${RADA()} ${c.n}: ${ileKrokow(c.kroki.length)} i szczyt zdobyty! 🚩 (Daję radę – PAU)` }).catch(() => 0); },
  forma(b) { D.forma = b.dataset.id; zapisz(); rysuj(); },
  kasuj() { if (!confirm("Usunąć wszystkie cele, kroki i szczyty? Tego nie da się cofnąć.")) return; D = pusty(); szkic = null; localStorage.removeItem(KLUCZ); info("Usunięte."); idz("szlak"); },
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) A[b.dataset.a](b); });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "maly") A.dodajmaly(); });
document.addEventListener("input", zbierz);
addEventListener("hashchange", rysuj);
addEventListener("resize", () => { if (spokojnie && $("gora")) rysuj(); });
rysuj();
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js");
