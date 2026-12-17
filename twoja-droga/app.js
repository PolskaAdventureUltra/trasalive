"use strict";
// © 2026 Polska Adventure Ultra. Wszelkie prawa zastrzeżone.
// Twoja droga – PAU: własne okrążenie Polski. 1 km ruchu = 1 km drogi. Wpisy tylko w localStorage, bez serwera.
const $ = (id) => document.getElementById(id), KLUCZ = "pau-twoja-droga-v1";
const PUSTE = () => ({ odp: {}, gotowe: false, waga: 0, wpisy: [] });
let D = PUSTE(), krok = -1, ekran = "droga", otwarty = null, pokazKm = 0, t, ruch = null, petla = 0;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Przyjmuje tylko znane pola i wartości, także z wczytanej kopii
function czysc(o) {
  const c = PUSTE(), q = (k, w) => (PYTANIA.find((p) => p.k === k).o.some((x) => x[0] === w));
  const j = (Array.isArray(o?.odp?.jak) ? o.odp.jak : []).filter((x) => q("jak", x)); if (j.length) c.odp.jak = j;
  for (const k of ["tydz", "stop"]) if (q(k, o?.odp?.[k])) c.odp[k] = o.odp[k];
  c.gotowe = !!(o?.gotowe && c.odp.jak && c.odp.tydz && c.odp.stop); c.waga = o?.waga >= 25 && o.waga <= 300 ? Number(o.waga) : 0;
  c.wpisy = (Array.isArray(o?.wpisy) ? o.wpisy : []).filter((w) => w && /^\d{4}-\d\d-\d\d$/.test(w.d) && w.k >= .1 && w.k <= 300 && Object.keys(TEMPO).includes(w.t))
    .map((w) => ({ d: w.d, k: Number(w.k), t: w.t, ...(w.a && { a: 1 }), ...(["lepiej", "tak", "gorzej"].includes(w.n) && { n: w.n }) }));
  return c;
}
try { D = czysc(JSON.parse(localStorage.getItem(KLUCZ))); } catch { /* pierwszy raz albo tryb prywatny */ }
const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(D)); } catch { info("Telefon nie pozwolił zapisać danych. Wyłącz tryb prywatny."); } };
const info = (s) => { $("info").textContent = s; $("info").classList.add("jest"); clearTimeout(t); t = setTimeout(() => $("info").classList.remove("jest"), 3200); };
const liczba = (n) => n.toLocaleString("pl-PL", { maximumFractionDigits: n < 100 ? 1 : 0 });

// ---------- trasa ----------
const DL = TRASA.map((p, i) => (i ? Math.hypot(p[0] - TRASA[i - 1][0], p[1] - TRASA[i - 1][1]) : 0)), SUMA = DL.reduce((a, b) => a + b, 0);
const punkt = (u) => { let d = Math.min(1, Math.max(0, u)) * SUMA; for (let i = 1; i < TRASA.length; i++) { if (d <= DL[i] || i === TRASA.length - 1) { const k = Math.min(1, d / DL[i]), [a, b] = TRASA[i - 1], [x, y] = TRASA[i]; return [a + (x - a) * k, b + (y - b) * k]; } d -= DL[i]; } };
for (const p of PRZYSTANKI) { // miejsce na trasie najbliższe prawdziwemu położeniu
  const x = 6 + (p.w[1] - 14.12) * 28.3, y = 6 + (54.83 - p.w[0]) * 46; let n = 1e9;
  for (let u = 0; u < 1; u += .001) { const q = punkt(u), d = Math.hypot(q[0] - x, q[1] - y); if (d < n - .01) { n = d; p.u = u; } }
}
PRZYSTANKI[0].u = 0; PRZYSTANKI.sort((a, b) => a.u - b.u);
const cel = () => 4000, suma = () => Math.round(D.wpisy.reduce((s, w) => s + w.k, 0) * 100) / 100, okr = () => Math.floor(suma() / cel()); // okr: pełne okrążenia
const km = () => Math.round((suma() - okr() * cel()) * 100) / 100, byl = (p) => km() / cel() >= p.u - 1e-9; // kilometr to kilometr
const ost = () => [...PRZYSTANKI].reverse().find(byl);
const nast = () => PRZYSTANKI.find((p) => !byl(p));
const D_TRASY = TRASA.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
function mapa() {
  const n = nast(), q = n && punkt(n.u), koniec = q && q[0] > 200;
  return `<svg viewBox="-12 -10 320 300" role="img" aria-label="Schematyczna mapa Twojej drogi dookoła Polski"><path class="kraj" d="${KONTUR}"/><path class="t0" d="${D_TRASY}"/><path class="t1" id="slad" d="${D_TRASY}" pathLength="1000" stroke-dasharray="0 1000"/>
    ${PRZYSTANKI.map((p) => { const [x, y] = punkt(p.u); return `<circle class="p ${byl(p) ? "byl" : ""}" cx="${x}" cy="${y}" r="${p.m ? 4.5 : 2.2}"/>`; }).join("")}
    ${suma() ? "" : '<text x="234" y="176" text-anchor="end">Lublin: tu zaczynasz</text>'}${q ? `<text x="${q[0] + (koniec ? (n.u < .03 ? 14 : -12) : 12)}" y="${q[1] + (q[1] > 200 ? -10 : q[1] < 60 ? 20 : n.u < .03 ? -20 : 4)}" text-anchor="${koniec ? "end" : "start"}">${n.n}</text>` : ""}
    <circle class="halo" r="15"/><circle class="ja" r="7"/></svg>`;
}
function ustaw(k) {
  const u = k / cel(), [x, y] = punkt(u); if (!$("slad")) return;
  $("slad").setAttribute("stroke-dasharray", `${u * 1000} 1000`);
  document.querySelectorAll(".ja,.halo").forEach((c) => { c.setAttribute("cx", x); c.setAttribute("cy", y); });
  if ($("ilekm") && !ruch) $("ilekm").textContent = ile(k);
  if ($("tor")) { const p = ost(), n = nast() || { u: 1 }; $("tor").style.setProperty("--x", `${Math.min(100, Math.max(0, (u - p.u) / (n.u - p.u) * 100))}%`); }
}
function przesun() { // kropka płynnie idzie do nowego miejsca
  const a = pokazKm, b = km(), od = performance.now(), czas = matchMedia("(prefers-reduced-motion: reduce)").matches || a === b ? 0 : 1300; pokazKm = b;
  const f = (n) => { const s = czas ? Math.min(1, (n - od) / czas) : 1; ustaw(a + (b - a) * (1 - (1 - s) ** 3)); if (s < 1) requestAnimationFrame(f); }; ustaw(a); requestAnimationFrame(f);
}

// ---------- ekrany ----------
const ile = (n) => liczba(Math.round(n * 10) / 10);
const doN = () => { const n = nast(); return n ? Math.max(.1, n.u * cel() - km()) : 0; };
let rodzaj = null, auto = false, kiedy = 0; // wybór przy wpisie
const czym = () => rodzaj || (TEMPO[dzisTyp()] ? dzisTyp() : "spacer");
const IKONY = { spacer: "🚶", bieg: "🏃", rower: "🚲", woda: "🛶", wozek: "🧑‍🦽" };
const wpis = () => `<div class="rodzaje" role="group" aria-label="Rodzaj ruchu">${Object.entries(TEMPO).map(([k, [n]]) => `<button data-r="${k}" aria-pressed="${k === czym()}"><span>${IKONY[k]}</span>${n}</button>`).join("")}</div>
  <label class="auto"><input type="checkbox" id="auto" ${auto ? "checked" : ""}> Zamiast jazdy samochodem</label>
  <label class="kiedy">Kiedy? <select id="kiedy">${["dziś", "wczoraj", "przedwczoraj"].map((n, i) => `<option value="${i}" ${i === kiedy ? "selected" : ""}>${n}</option>`).join("")}</select></label>
  <div class="minuty">${[1, 2, 5, 10].map((k) => `<button data-km="${k}">${k} km</button>`).join("")}</div><div class="inne"><input id="wlasne" inputmode="decimal" placeholder="inna liczba, np. 3,4" aria-label="Inna liczba kilometrów"><button data-a="wlasne">Dodaj</button></div>
  <details><summary>Nie wiem, ile to było kilometrów</summary><input id="ilemin" inputmode="numeric" placeholder="Ile minut?" aria-label="Ile minut"><p class="szary male" id="wynik">Wpisz minuty, a policzymy w przybliżeniu.</p></details>`;
// ---------- raport ----------
const poczTyg = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - dzien()); return d; };
function licz(w) {
  const s = { km: 0, min: 0, who: 0, kcal: 0, kroki: 0, co2: 0, dni: new Set(w.map((x) => x.d)).size };
  for (const x of w) { const [, v, met] = TEMPO[x.t] || TEMPO.spacer, m = x.k / v * 60; s.km += x.k; s.min += m; s.who += met >= 6 ? m * 2 : m; s.kcal += met * (D.waga || 70) * m / 60; if (x.t === "spacer" || x.t === "bieg") s.kroki += x.k * KROKI; if (x.a) s.co2 += x.k * CO2; }
  return s;
}
const czas = (m) => { const n = Math.round(m); return n < 60 ? `${n} min` : `${Math.floor(n / 60)} h ${n % 60 ? `${n % 60} min` : ""}`; };
const tyś = (n) => Math.round(n).toLocaleString("pl-PL");
const kafle = (s) => `<div class="kafle"><div><b>${czas(s.min)}</b>w ruchu</div>${s.kcal ? `<div><b>ok. ${tyś(Math.round(s.kcal / 10) * 10)}</b>kcal spalonych</div>` : ""}${s.kroki ? `<div><b>ok. ${tyś(Math.round(s.kroki / 100) * 100)}</b>kroków</div>` : ""}${s.co2 ? `<div class="eko"><b>${s.co2 < 1000 ? `${tyś(s.co2)} g` : `${ile(s.co2 / 1000)} kg`}</b>CO₂ mniej niż autem</div>` : ""}</div>`;
const zdrowie = (s) => { const p = Math.min(100, s.who / WHO * 100), r = Math.ceil(WHO - s.who); return `<div class="zdr"><div class="pas" role="img" aria-label="${Math.round(p)} procent zalecanego ruchu"><i style="width:${p}%"></i></div><p>${r > 0 ? `Do zalecanych <b>${WHO} minut ruchu w tygodniu</b> brakuje Ci ${r} min.` : `<b>Cel tygodnia zaliczony!</b> Światowa Organizacja Zdrowia zaleca dorosłym ${WHO} minut ruchu w tygodniu. Intensywny, np. bieg, liczy się podwójnie.`}</p></div>`; };
const NASTROJ = [["lepiej", "😊", "Lepiej"], ["tak", "😐", "Tak samo"], ["gorzej", "😮‍💨", "Gorzej"]];
const tydzienWpisy = () => D.wpisy.filter((w) => w.d >= iso(poczTyg()));
// odcinek między przystankami: tu widać nawet krótki spacer
const odcinek = () => { const p = ost(), n = nast(), b = n || { n: "Lublin, meta", u: 1 }; return `<div class="odc"><div class="tor"><i id="tor"></i></div><div class="konce"><span>${p.n}</span><span>${b.n}</span></div></div>`; };
const tablica = () => { const n = nast(); return `<div class="licznik"><b><span id="ilekm"></span> <small>/ 4000 km</small>${okr() ? `<em>Okrążenie ${okr() + 1}</em>` : ""}</b><span>${n ? `Za ${ile(doN())} km<strong>${n.n}</strong>` : `Za ${ile(cel() - km())} km<strong>Lublin, meta</strong>`}</span></div>${odcinek()}`; };
const KAMIENIE = [[.1, "Pierwszy krok", "👣"], [5, "5 km", "🥾"], [10, "10 km", "💪"], [25, "25 km", "🔥"], [50, "50 km", "⭐"], [100, "100 km", "🏅"], [250, "250 km", "🚀"], [500, "500 km", "🦅"], [1000, "1000 km", "🏆"], [2000, "Połowa", "⛰️"], [3000, "3000 km", "🌟"], [4000, "Cała Polska", "👑"]];
const kmP = (p) => Math.round(p.u * cel() * 10) / 10;
const pieczatki = () => [...KAMIENIE.map(([k, n, e]) => ({ k, n, e, typ: "km" })), ...PRZYSTANKI.map((p, i) => ({ k: i ? kmP(p) : .1, n: p.n, e: p.e, i, typ: "miasto" }))];
const pieczec = (p, nowa = "") => `<${p.typ === "miasto" ? `button data-p="${p.i}"` : "div"} class="pieczec ${p.typ} ${nowa}" style="--k:${(p.n.length * 7) % 13 - 6}deg"><span>${p.e}</span><b>${p.n}</b></${p.typ === "miasto" ? "button" : "div"}>`;
const dzisTyp = () => { const j = D.odp.jak; if (!j) return "spacer"; const d = tydzien()[dzien()][1], k = Object.keys(NAZWY).find((x) => NAZWY[x] === d); return k || j[0]; };
const scena = () => { // nieruchomy obraz: nie zużywa baterii
  const cv = $("scena"); if (!cv || ruch) return; const n = nast(); Scena.rysuj(cv, { km: km(), typ: dzisTyp(), znak: n && { n: n.n, km: kmP(n) } });
};
addEventListener("resize", scena);
const chelm = () => PRZYSTANKI.find((p) => p.n === "Chełm").u * cel() - km();
function kreator() {
  if (krok < 0) return `<p class="haslo">Wirtualny trening dookoła Polski</p><h1>Obejdź całą Polskę po swojej okolicy.</h1><p>Chodzisz, biegasz, jeździsz albo wiosłujesz tam, gdzie mieszkasz. Każdy Twój <b>prawdziwy kilometr</b> przesuwa Cię o kilometr po trasie dookoła Polski.</p><canvas id="scena" role="img" aria-label="Postać wyrusza z Lublina"></canvas><h2>Ile kilometrów masz dziś za sobą?</h2><p class="szary male">Spacer z psem i droga do sklepu też się liczą.</p>${wpis()}`;
  const p = PYTANIA[krok], w = D.odp[p.k];
  return `<div class="postep" role="img" aria-label="Pytanie ${krok + 1} z ${PYTANIA.length}">${PYTANIA.map((_, i) => `<i class="${i <= krok ? "jest" : ""}"></i>`).join("")}</div><h1>${p.t}</h1>${p.p ? `<p class="szary">${p.p}</p>` : ""}
    <div class="wybor">${p.o.map(([v, e, n]) => { const t = Math.ceil(chelm() / Number(v)); return `<button data-o="${v}" aria-pressed="${p.wiele ? !!w?.includes(v) : w === v}"><span>${e}</span><span>${n}${p.k === "tydz" && t > 0 ? `<small>Chełm, pierwszy duży cel: za ok. ${t} tyg.</small>` : ""}</span></button>`; }).join("")}</div>
    <button class="duzy" data-a="nastepne" ${w?.length ? "" : "disabled"}>${krok === PYTANIA.length - 1 ? "Gotowe, idę dalej" : "Dalej"}</button>${krok ? '<button class="wroc" data-a="wstecz">Wróć</button>' : ""}`;
}
const dzien = () => (new Date().getDay() + 6) % 7;
const tydzien = () => ["pn.", "wt.", "śr.", "czw.", "pt.", "sob.", "niedz."].map((d, i) => { const j = D.odp.jak; return i === 2 || i === 6 ? [d, "Odpoczynek", "też się liczy"] : [d, NAZWY[j[(i > 2 ? i - 1 : i) % j.length]], `${ile(Number(D.odp.tydz) / 5)} km`]; });
const hart = () => { const h = HART[D.odp.stop]; return `<div class="karta hart"><small>Hart ducha na dziś</small><p>${h[new Date().getDate() % h.length]}</p></div>`; };
const E = {
  droga() {
    const dz = tydzien()[dzien()];
    const np = pieczatki().filter((p) => p.k > suma()).sort((x, y) => x.k - y.k)[0];
    return `<div class="okno"><canvas id="scena" role="img" aria-label="Krajobraz na Twojej drodze"></canvas>${tablica()}</div>${np ? `<p class="cel2"><span>${np.e}</span> Następna pieczątka: <b>${np.n}</b>, za ${ile(Math.max(.1, np.k - suma()))} km</p>` : ""}
      <div class="karta"><h2>Dziś: ${dz[1].toLowerCase()}${dz[1] === "Odpoczynek" ? "" : `, ${dz[2]}`}</h2><p class="szary male">Ile kilometrów masz dziś za sobą?</p>${wpis()}</div><div class="mapa">${mapa()}</div>${hart()}`;
  },
  ruch() {
    return `<div class="okno wielkie"><canvas id="scena" role="img" aria-label="Twoja postać idzie przez Polskę"></canvas><div class="plus">+<span id="plus">0</span> km</div></div><div id="nagroda"></div>`;
  },
  plan() {
    const t = licz(tydzienWpisy()), c = licz(D.wpisy), nas = D.wpisy.filter((w) => w.n), lep = nas.filter((w) => w.n === "lepiej").length;
    return `<h1>Mój raport</h1><div class="karta raport"><h2>Ten tydzień: ${ile(t.km)} km</h2>${kafle(t)}${zdrowie(t)}</div>
      <div class="karta raport"><h2>Cała droga: ${ile(c.km)} km</h2>${kafle(c)}${nas.length ? `<p class="czuje">😊 Po ruchu czujesz się lepiej: <b>${lep} na ${nas.length}</b> razy.</p>` : ""}</div>
      <details><summary>Jak to liczymy?</summary><p class="male">Kalorie są przybliżone: zależą od rodzaju ruchu, tempa i wagi. Waga jest zapisana tylko w tym telefonie.</p><label class="male" for="waga">Moja waga (kg), jeśli chcesz podać</label><input id="waga" inputmode="numeric" placeholder="przyjmujemy 70" value="${D.waga || ""}"><p class="male">CO₂ liczymy tylko wtedy, gdy zaznaczysz, że ruch zastąpił jazdę autem: ${CO2} g na km, czyli średnia nowych aut w UE. To nie jest porada medyczna.</p></details>
      ${E.planTyg()}`;
  },
  wiecej() {
    const w = D.wpisy.map((x, i) => ({ ...x, i })).sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : y.i - x.i)).slice(0, 30);
    return `<h1>Więcej</h1>${naEkranie ? "" : `<div class="karta"><h2>Ikonka na telefonie</h2>${inst ? '<button class="duzy" data-a="instaluj">Zainstaluj</button>' : ""}<p><b>iPhone:</b> otwórz tę stronę w Safari, stuknij trzy kropki → „Udostępnij” → „Do ekranu głównego” → „Dodaj”.</p><p><b>Android:</b> w Chrome stuknij trzy kropki → „Zainstaluj i utwórz skrót” → „Zainstaluj”.</p><p class="szary male">Na iPhonie ikonka ma osobną pamięć. Dodaj ją na początku albo przenieś wpisy kopią.</p></div>`}
      <div class="karta"><h2>Moje wpisy</h2>${w.length ? w.map((x) => `<div class="wpis"><span>${IKONY[x.t]}</span><span><b>${ile(x.k)} km</b><small>${x.d.split("-").reverse().join(".")} · ${TEMPO[x.t][0]}</small></span><button data-usun="${x.i}" aria-label="Usuń wpis ${ile(x.k)} km">Usuń</button></div>`).join("") : '<p class="szary">Jeszcze nie ma wpisów.</p>'}</div>
      <div class="karta"><h2>Twoje dane</h2><p>Wpisy są zapisane <b>tylko w tym telefonie</b>. Nie ma konta, reklam ani śledzenia. Nie odzyskamy danych, jeśli wyczyścisz przeglądarkę, więc rób kopię.</p><button class="drugi" data-a="kopia">Zapisz kopię</button><label class="drugi plik">Wczytaj kopię<input type="file" id="wczytaj" accept=".json,application/json"></label><button class="drugi zle" data-a="kasuj">Usuń wszystko</button></div>
      <div class="karta"><h2>Chcesz więcej?</h2><p><a href="../pau2027/">Prawdziwe wyzwanie: 4000 km dookoła Polski</a></p><p><a href="../">Pozostałe aplikacje PAU</a></p><p>Uwagi i pomysły: <a href="mailto:kontakt@trasalive.pl?subject=Twoja%20droga%20%E2%80%93%20PAU">kontakt@trasalive.pl</a></p></div>`;
  },
  planTyg: () => `<h2>Plan na tydzień</h2><p class="szary">Ten plan to propozycja. Zmieniaj kolejność, jak Ci wygodnie. Opuszczony dzień niczego nie zabiera: Twoja droga czeka.</p><div class="karta">${tydzien().map(([a, b, c], i) => `<div class="dzien ${i === dzien() ? "dzis" : ""}"><b>${a}</b><span>${b}</span><em>${c}</em></div>`).join("")}</div><p class="szary male">Jeśli chorujesz, coś Cię boli albo wracasz po dłuższej przerwie, zapytaj najpierw lekarza, jaki ruch jest dla Ciebie dobry.</p>`,
  przystanki() {
    const w = pieczatki(), m = w.filter((p) => p.k <= suma()).sort((x, y) => y.k - x.k), d = w.filter((p) => p.k > suma()).sort((x, y) => x.k - y.k);
    return `<h1>Mój paszport</h1><p class="szary">Masz ${m.length} z ${w.length} pieczątek. Stuknij miasto, żeby je odwiedzić.</p>${m.length ? `<div class="album">${m.map((p) => pieczec(p)).join("")}</div>` : ""}${d.length ? "<h2>Przed Tobą</h2>" : ""}<div class="album">${d.map((p) => `<div class="pieczec pusta"><span>${p.e}</span><b>${p.n}</b><small>za ${ile(p.k - suma())} km</small></div>`).join("")}</div>`;
  },
  przystanek() {
    const p = PRZYSTANKI[otwarty];
    return `<button class="wroc" data-e="przystanki">← Mój paszport</button><div class="znak">${p.e}</div><h1>${p.n}</h1><p>${p.m || "Miasto na trasie Polska Adventure Ultra."}</p>${p.s ? `<div class="karta smak"><h2>Smak z tej okolicy</h2><p>${p.s}</p></div>` : ""}
      <div class="karta"><h2>Chcesz zobaczyć to na żywo?</h2><p>Zaplanuj wyjazd i prowadź dziennik podróży w <a href="../travel/">Travel – PAU</a>.</p></div><button class="duzy" data-e="droga">Idę dalej</button>`;
  },
};
function rysuj() {
  $("menu").hidden = !D.gotowe || !!ruch; $("app").innerHTML = ruch ? E.ruch() : D.gotowe ? E[ekran]() : kreator();
  document.querySelectorAll("#menu button").forEach((b) => { if (b.dataset.e === ekran || (ekran === "przystanek" && b.dataset.e === "przystanki")) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  if (!ruch && D.gotowe && ekran === "droga") przesun(); scena();
}
const idz = (e) => { ekran = e; rysuj(); scrollTo(0, 0); };
function dodaj(k) {
  const przed = suma(), od = km(), okrP = okr(), kon = nast(), data = new Date(); data.setDate(data.getDate() - kiedy);
  const d = iso(data), dni = () => D.wpisy.reduce((s, w) => { s[w.d] = (s[w.d] || 0) + w.k; return s; }, {}), rekord = Math.max(0, ...Object.entries(dni()).filter((x) => x[0] !== d).map((x) => x[1]));
  k = Math.round(k * 100) / 100; const typ = czym(), wp = { d, k, t: typ, ...(auto && { a: 1 }) }; D.wpisy.push(wp); zapisz(); navigator.storage?.persist?.().catch(() => {});
  ruch = { typ, wp, od, ile: k, meta: okr() > okrP, nowe: pieczatki().filter((p) => p.k <= suma() && p.k > (przed >= .1 ? przed : 0)).sort((x, y) => x.k - y.k), rekord: rekord > 0 && dni()[d] > rekord, dni: Object.keys(dni()).length };
  kiedy = 0;
  auto = false; ekran = "droga"; cancelAnimationFrame(petla); rysuj(); scrollTo(0, 0);
  const cv = $("scena"), s0 = performance.now(), T = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 3200, R = ruch, pas = Math.min(R.ile, 6), zn = kon && { n: kon.n, km: kmP(kon) };
  const f = (t0) => {
    if (ruch !== R || !cv.isConnected) return; const s = T ? Math.min(1, Math.max(0, (t0 - s0) / T)) : 1, e = s < .5 ? 2 * s * s : 1 - (2 - 2 * s) ** 2 / 2, kon1 = s === 1;
    Scena.rysuj(cv, { km: (R.od + R.ile - pas + pas * e) % cel(), f: (t0 - s0) / 1000, idzie: !kon1, typ: R.typ, znak: R.ile <= 6 ? zn : null }); $("plus").textContent = ile(R.ile * e);
    if (kon1 && !R.ok) { R.ok = 1; nagroda(); } if (!kon1) petla = requestAnimationFrame(f);
  }; petla = requestAnimationFrame(f);
}
function nagroda() {
  const R = ruch, n = nast(), v = R.nowe.slice(-4); if (v.length) navigator.vibrate?.([40, 60, 90]);
  const tyt = R.meta ? "Cała Polska za Tobą!" : v.length ? (v.length > 1 ? "Nowe pieczątki!" : "Nowa pieczątka!") : R.rekord ? "Twój najdłuższy dzień!" : "Jesteś coraz dalej.";
  $("nagroda").innerHTML = `<h1>${tyt}</h1>${v.length ? `<div class="album nowe">${v.map((p) => pieczec(p, "nowa")).join("")}</div>` : ""}<p class="fakty"><b>${ile(suma())} km</b> własną siłą. Dni w drodze: ${R.dni}.${R.rekord && v.length ? " To był Twój najdłuższy dzień!" : ""}${n ? ` Dalej: <b>${n.n}</b>, za ${ile(doN())} km.` : ""}</p>
    <div class="karta raport"><h2>Co dał Ci ten ruch</h2>${kafle(licz([R.wp]))}<h3>Twój tydzień</h3>${zdrowie(licz(tydzienWpisy()))}<h3>Jak się teraz czujesz?</h3><div class="nastroj">${NASTROJ.map(([v, e, n]) => `<button data-n="${v}" aria-pressed="false"><span>${e}</span>${n}</button>`).join("")}</div></div>
    <button class="duzy" data-a="koniec">${D.gotowe ? "Dalej" : "Idę dalej. Ułóż mi tydzień"}</button><button class="drugi" data-a="pochwal">Pochwal się obrazkiem</button>`;
}
async function pochwal() {
  const cv = document.createElement("canvas"), sc = document.createElement("canvas"), c = cv.getContext("2d"), p = ost(); cv.width = cv.height = 1080; await document.fonts.load("90px Barlow");
  Scena.rysuj(sc, { km: km(), f: .18, idzie: true, typ: dzisTyp(), szer: 540, wys: 300 }); c.fillStyle = "#0e0f11"; c.fillRect(0, 0, 1080, 1080); c.drawImage(sc, 0, 0, 1080, 600);
  c.fillStyle = "#fff"; c.font = "210px Barlow"; c.fillText(`${ile(suma())} km`, 60, 800, 960); c.fillStyle = "#ff6a2b"; c.font = "66px Barlow"; c.fillText("MOJA DROGA DOOKOŁA POLSKI", 64, 890); c.fillStyle = "#cdd2da"; c.font = "600 40px system-ui,sans-serif"; c.fillText(`Ostatni przystanek: ${p.n}`, 64, 955); c.font = "32px system-ui,sans-serif"; c.fillText("Twoja droga – PAU · trasalive.pl/twoja-droga", 64, 1020);
  cv.toBlob((b) => b && daj(new File([b], "twoja-droga-pau.png", { type: "image/png" }), "Obrazek zapisany w Pobranych."));
}
async function daj(plik, tekst) { // telefon: „Udostępnij”, komputer: pobranie
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [plik] })) { try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const l = document.createElement("a"); l.href = URL.createObjectURL(plik); l.download = plik.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); info(tekst);
}
let inst = null; // okno instalacji Chrome
const naEkranie = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); inst = e; if (D.gotowe && ekran === "wiecej") rysuj(); });
const zPola = (id) => { const n = parseFloat($(id).value.replace(",", ".")); return Number.isFinite(n) ? n : 0; };
function przelicz() { const m = $("ilemin") ? zPola("ilemin") : 0; if (m > 0) { const k = Math.round(m / 60 * TEMPO[czym()][1] * 10) / 10; $("wlasne").value = String(k).replace(".", ","); $("wynik").textContent = `To około ${ile(k)} km. Liczba jest już wpisana, stuknij „Dodaj”.`; } }
document.addEventListener("input", (e) => { if (e.target.id === "ilemin") przelicz(); if (e.target.id === "auto") auto = e.target.checked; if (e.target.id === "kiedy") kiedy = Number(e.target.value); });
document.addEventListener("change", async (e) => {
  if (e.target.id === "wczytaj" && e.target.files[0]) {
    let o = null; try { o = JSON.parse(await e.target.files[0].text()); } catch { /* zły plik */ } e.target.value = "";
    if (o?.aplikacja !== "twoja-droga-pau") return info("To nie jest kopia z Twojej drogi.");
    const n = czysc(o.dane); if (!confirm(`Wczytać kopię (wpisy: ${n.wpisy.length})? Zastąpi obecne wpisy (${D.wpisy.length}).`)) return;
    D = n; zapisz(); ekran = "droga"; krok = D.wpisy.length && !D.gotowe ? 0 : -1; pokazKm = km(); rysuj(); scrollTo(0, 0); info("Kopia wczytana.");
  }
  if (e.target.id === "waga") { const w = zPola("waga"); D.waga = w >= 25 && w <= 300 ? w : 0; zapisz(); rysuj(); info("Przeliczone."); }
});
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b || b.disabled) return; const { a, o, e, p, km: ilekm, r, n: nas } = b.dataset;
  if (r) { rodzaj = r; document.querySelectorAll("[data-r]").forEach((x) => x.setAttribute("aria-pressed", x === b)); przelicz(); return; }
  if (nas) { ruch.wp.n = nas; zapisz(); document.querySelectorAll("[data-n]").forEach((x) => x.setAttribute("aria-pressed", x === b)); return; }
  if (a === "kasuj") { if (!confirm("Usunąć wszystkie wpisy i pieczątki? Tego nie da się cofnąć.")) return; D = PUSTE(); krok = -1; pokazKm = 0; ekran = "droga"; zapisz(); rysuj(); scrollTo(0, 0); info("Usunięte."); }
  else if (b.dataset.usun) { const w = D.wpisy[b.dataset.usun]; if (w && confirm(`Usunąć wpis ${ile(w.k)} km?`)) { D.wpisy.splice(b.dataset.usun, 1); zapisz(); pokazKm = km(); rysuj(); } }
  else if (a === "kopia") daj(new File([JSON.stringify({ aplikacja: "twoja-droga-pau", wersja: 1, dane: D })], `twoja-droga-kopia-${iso(new Date())}.json`, { type: "application/json" }), "Kopia zapisana w Pobranych.");
  else if (a === "instaluj") { inst?.prompt(); inst = null; rysuj(); }
  else if (a === "pochwal") pochwal();
  else if (a === "koniec") { ruch = null; if (!D.gotowe) krok = 0; pokazKm = km(); rysuj(); scrollTo(0, 0); }
  else if (a === "start") { krok = 0; rysuj(); scrollTo(0, 0); }
  else if (a === "wstecz") { krok = Math.max(0, krok - 1); rysuj(); scrollTo(0, 0); }
  else if (a === "nastepne") { if (krok < PYTANIA.length - 1) krok++; else { D.gotowe = true; zapisz(); } rysuj(); scrollTo(0, 0); }
  else if (o) { const q = PYTANIA[krok]; if (q.wiele) { const w = D.odp[q.k] || []; D.odp[q.k] = w.includes(o) ? w.filter((x) => x !== o) : [...w, o]; } else D.odp[q.k] = o; rysuj(); document.querySelector(`[data-o="${o}"]`).focus(); }
  else if (ilekm) dodaj(Number(ilekm));
  else if (a === "wlasne") { const k = zPola("wlasne"); if (k < .1 || k > 300) { info("Wpisz liczbę od 0,1 do 300 km."); $("wlasne").focus(); } else dodaj(k); }
  else if (p) { if (ruch) { ruch = null; pokazKm = km(); if (!D.gotowe) { krok = 0; rysuj(); return; } } otwarty = Number(p); idz("przystanek"); }
  else if (e) idz(e);
});
pokazKm = km(); if (suma() && !D.gotowe) krok = 0; rysuj(); document.fonts?.ready.then(scena);
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));

