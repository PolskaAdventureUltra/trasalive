"use strict";
// TrasaLive – Polska Adventure Ultra na żywo.
// Dane: ta sama baza co aplikacja PAU (Supabase), funkcja list_challenge_progress.
// Lista pojawia się tylko, gdy organizator włączy widoczność w aplikacji (challenge_settings.observers_visible).
// Klucz "publishable" jest z założenia publiczny – dostęp ograniczają funkcje i RLS w bazie.

const SUPABASE_URL = "https://ldzpelsvqtqoxhenbbsv.supabase.co";
const SUPABASE_KEY = "sb_publishable_D_2syaer9pzsc6nzKdY0xQ_8sIcmn_r";
const CHALLENGE_KM = 4000;
const ODSWIEZ_MS = 60 * 1000;

// Schematyczna trasa – ta sama co w aplikacji PAU (app.js: POLAND_OUTLINE_D, CHALLENGE_ROUTE).
const KONTUR_D = "M8.0 47.7 L18.8 45.4 L41.7 37.5 L64.5 30.6 L84.5 16.7 L113.0 6.0 L127.3 7.9 L138.7 16.7 L133.0 24.5 L144.4 28.3 L161.6 23.6 L184.4 26.4 L210.1 29.2 L252.9 27.8 L272.9 39.8 L272.9 58.4 L284.3 83.9 L284.3 104.8 L264.3 123.3 L277.2 134.0 L277.2 155.8 L290.0 183.6 L275.8 211.4 L247.2 248.5 L254.4 274.0 L230.1 267.0 L201.5 256.8 L175.9 267.0 L155.9 248.5 L140.2 253.1 L118.8 230.9 L107.3 216.0 L84.5 210.5 L70.2 199.8 L58.8 202.1 L41.7 192.9 L26.0 189.6 L30.3 174.3 L23.1 155.8 L18.8 132.6 L17.4 109.4 L6.0 97.8 L13.1 76.9 L8.0 47.7 Z";
const TRASA = [[246.3, 172.0], [282.9, 168.3], [290.0, 183.6], [275.7, 211.4], [247.2, 248.5], [254.3, 274.0], [230.1, 267.0],
  [201.5, 256.8], [175.8, 267.0], [155.8, 248.5], [140.2, 253.1], [118.7, 230.9], [107.3, 216.0], [84.5, 210.5],
  [70.2, 199.8], [58.8, 202.1], [41.7, 192.8], [26.0, 189.6], [30.3, 174.3], [23.1, 155.7], [18.8, 132.6],
  [17.4, 109.4], [6.0, 97.8], [13.1, 76.9], [8.0, 47.7], [18.8, 45.4], [41.7, 37.5], [64.5, 30.6],
  [84.5, 16.7], [113.0, 6.0], [127.3, 7.9], [138.7, 16.7], [133.0, 24.5], [144.4, 28.3], [161.6, 23.6],
  [184.4, 26.4], [210.1, 29.2], [252.9, 27.8], [272.9, 39.8], [272.9, 58.4], [284.3, 83.9], [284.3, 104.7],
  [264.3, 123.3], [277.2, 134.0], [277.2, 155.7], [282.9, 168.3], [246.3, 172.0]];

// Partnerzy jak w aplikacji PAU (CHALLENGE_PARTNERS).
const PARTNERZY = [
  { name: "Cedrus", url: "https://cedrus.com.pl/", logo: "cedrus.png" },
  { name: "TVP3 Lublin", url: "https://lublin.tvp.pl/", logo: "tvplublin.png" },
  { name: "Agnieszka Danieluk", url: "https://agnieszkadanieluk.pl/", logo: "agnieszkadanieluk.png" },
  { name: "4evolve", url: "https://4evolve.com/pl/", logo: "4evolve.png" },
  { name: "Gospodarstwo rolne Szymon Gorzałczany", url: "https://gospodarstwo-gorzalczany.pl/", logo: "szymong.png" },
  { name: "Stokrotka", url: "https://stokrotka.pl/", logo: "stokrotka.png" },
  { name: "MOSiR Lublin", url: "https://mosir.lublin.pl/", logo: "mosir.png" },
  { name: "ZyskWFirmie", url: "https://zyskwfirmie.pl/", logo: "zyskwfirmie.png" },
  { name: "Sport Serwis Piotr Masicz", url: "https://masicz.pl/", logo: "masicz.png" },
];

const dniTemu = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
// Dane przykładowe – wyraźnie oznaczone, tylko po kliknięciu „Zobacz przykład”.
const PRZYKLAD = [
  { bib: 12, start: dniTemu(9), km_bieg: 612.4, km_rower: 1480.2, km_kajak: 96.0, minut_temu: 18 },
  { bib: 7, start: dniTemu(9), km_bieg: 540.0, km_rower: 1210.7, km_kajak: 0, minut_temu: 95 },
  { bib: 23, start: dniTemu(7), km_bieg: 288.3, km_rower: 702.5, km_kajak: 41.2, minut_temu: 60 * 7 },
];

const $ = (id) => document.getElementById(id);
const KOLORY = ["#ff6a3d", "#ffd23d", "#5ec8ff", "#9be36a", "#e58cff", "#ff9fb0"];
let trybPrzyklad = false;
let wybrany = null;      // numer startowy wybranego zawodnika (karta pod mapą)
let ostatni = [];        // ostatnio narysowani zawodnicy (posortowani)
let timer = null;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fmtKm(km) {
  return km.toLocaleString("pl-PL", { maximumFractionDigits: km < 100 ? 1 : 0 });
}

function ileTemu(date) {
  const min = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (min < 2) return "przed chwilą";
  if (min < 60) return `${min} min temu`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} godz. temu`;
  const d = Math.round(h / 24);
  return d === 1 ? "wczoraj" : `${d} dni temu`;
}

function dzienWyprawy(start) {
  const [y, m, d] = start.split("-").map(Number);
  const dni = Math.floor((Date.now() - new Date(y, m - 1, d).getTime()) / 86400000) + 1;
  return dni >= 1 ? dni : null;
}

function rysujTrase() {
  $("kontur").setAttribute("d", KONTUR_D);
  $("trasa").setAttribute("d", TRASA.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" "));
}

function rysujPartnerow() {
  $("loga").innerHTML = PARTNERZY.map((p) =>
    `<a href="${esc(p.url)}" rel="noopener" title="${esc(p.name)}"><img src="partners/${esc(p.logo)}" alt="${esc(p.name)}"></a>`
  ).join("");
}

// Publicznie pokazujemy tylko numer startowy (baza zwraca "Nr X" zamiast nicku).
function numer(p, i) {
  if (p.bib != null) return String(p.bib);
  const m = /^Nr (\d+)$/.exec(String(p.nick || ""));
  return m ? m[1] : String(i + 1);
}

function sumaKm(p) {
  return (Number(p.km_bieg) || 0) + (Number(p.km_rower) || 0) + (Number(p.km_kajak) || 0);
}

function rysuj(uczestnicy, przyklad) {
  const trasa = $("trasa");
  const dl = trasa.getTotalLength();
  const lista = $("lista");
  const punkty = $("punkty");
  const posortowani = uczestnicy.slice().sort((a, b) => sumaKm(b) - sumaKm(a));

  lista.innerHTML = posortowani.map((p, i) => {
    const km = sumaKm(p);
    const pct = Math.min(100, (km / CHALLENGE_KM) * 100);
    const dzien = p.start ? dzienWyprawy(p.start) : null;
    const kiedy = p.updated_at ? ileTemu(new Date(p.updated_at)) : "";
    const kolor = KOLORY[i % KOLORY.length];
    const czesci = [["Bieg", p.km_bieg], ["Rower", p.km_rower], ["Kajak", p.km_kajak]]
      .filter(([, v]) => Number(v) > 0).map(([n, v]) => `${n} ${fmtKm(Number(v))}`).join(" · ");
    return `<li data-nr="${esc(numer(p, i))}" tabindex="0" role="button" aria-label="Pokaż szczegóły zawodnika nr ${esc(numer(p, i))}"${numer(p, i) === wybrany ? ' class="wybrany"' : ""}>
      <span class="miejsce">${i + 1}.</span>
      <span class="numer" style="background:${kolor}" title="Numer startowy">${esc(numer(p, i))}</span>
      <div class="dane">
        <div class="wiersz"><strong>Zawodnik nr ${esc(numer(p, i))}</strong><span class="km">${fmtKm(km)} km</span></div>
        <div class="pasek"><span style="width:${pct.toFixed(1)}%;background:${kolor}"></span></div>
        <div class="szczegoly">${pct.toFixed(1).replace(".", ",")}%${czesci ? " · " + czesci : ""}${dzien ? ` · dzień ${dzien}` : ""}${kiedy ? ` · ${kiedy}` : ""}</div>
      </div>
    </li>`;
  }).join("");

  // Pozycja na trasie = ułamek przebytych km (trasa schematyczna, bez GPS).
  punkty.innerHTML = posortowani.map((p, i) => {
    const frac = Math.min(1, sumaKm(p) / CHALLENGE_KM);
    const pt = trasa.getPointAtLength(frac * dl);
    const kolor = KOLORY[i % KOLORY.length];
    const nr = numer(p, i);
    return `<g class="zawodnik${nr === wybrany ? " wybrany" : ""}" data-nr="${esc(nr)}" tabindex="0" role="button" aria-label="Zawodnik nr ${esc(nr)} – pokaż szczegóły"><title>Nr ${esc(nr)} – ${fmtKm(sumaKm(p))} km (kliknij po szczegóły)</title>
      <circle class="pole" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="11"/>
      <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${nr === wybrany ? 7.5 : 5.5}" fill="${kolor}"/>
      <text x="${(pt.x + 8).toFixed(1)}" y="${(pt.y - 6).toFixed(1)}">${esc(numer(p, i))}</text></g>`;
  }).join("");

  const razem = posortowani.reduce((s, p) => s + sumaKm(p), 0);
  $("podsumowanie").innerHTML = posortowani.length
    ? `<div><span>${posortowani.length}</span>zawodników</div><div><span>${fmtKm(razem)}</span>km razem</div>` +
      (przyklad ? `<p class="uwaga">To dane przykładowe — tak będzie wyglądać ta strona w trakcie wyzwania. <button type="button" id="koniec-przykladu">Ukryj przykład</button></p>` : "")
    : "";
  const koniec = $("koniec-przykladu");
  if (koniec) koniec.addEventListener("click", () => { trybPrzyklad = false; wybrany = null; odswiez(); });
  ostatni = posortowani;
  rysujKarte();
}

const fmtData = (d) => d.toLocaleDateString("pl-PL", { day: "numeric", month: "long" });
const dniSlownie = (n) => (n === 1 ? "1 dzień" : `${n} dni`);

// Karta wybranego zawodnika – wyłącznie z danych, które już przychodzą z bazy (km, start, aktualizacja).
function rysujKarte() {
  const karta = $("karta-zawodnika");
  const i = ostatni.findIndex((p, j) => numer(p, j) === wybrany);
  if (i < 0) { karta.hidden = true; karta.innerHTML = ""; if (!ostatni.length) wybrany = null; return; }
  const p = ostatni[i];
  const nr = numer(p, i);
  const km = sumaKm(p);
  const pct = Math.min(100, (km / CHALLENGE_KM) * 100);
  const kolor = KOLORY[i % KOLORY.length];
  const dzien = p.start ? dzienWyprawy(p.start) : null;
  const naDzien = dzien ? km / dzien : null;
  const zostalo = Math.max(0, CHALLENGE_KM - km);
  const lider = sumaKm(ostatni[0]);
  const wiersze = [];
  wiersze.push(["Miejsce", `${i + 1} z ${ostatni.length}`]);
  wiersze.push(["Przebyte", `${fmtKm(km)} km z ${fmtKm(CHALLENGE_KM)} (${pct.toFixed(1).replace(".", ",")}%)`]);
  [["🏃 Bieg", p.km_bieg], ["🚴 Rower", p.km_rower], ["🛶 Kajak", p.km_kajak]]
    .forEach(([n, v]) => wiersze.push([n, `${fmtKm(Number(v) || 0)} km`]));
  if (dzien) wiersze.push(["Dzień wyprawy", String(dzien)]);
  if (naDzien) wiersze.push(["Średnio", `${fmtKm(naDzien)} km dziennie`]);
  if (i > 0) wiersze.push(["Strata do lidera", `${fmtKm(lider - km)} km`]);
  let meta = "";
  if (zostalo <= 0) meta = "🏁 Na mecie!";
  else {
    wiersze.push(["Do mety", `${fmtKm(zostalo)} km`]);
    if (naDzien > 0) {
      const dni = Math.ceil(zostalo / naDzien);
      meta = `Szacowana meta: <strong>${fmtData(new Date(Date.now() + dni * 864e5))}</strong> (za ${dniSlownie(dni)})`;
    }
  }
  if (p.updated_at) wiersze.push(["Ostatnia aktualizacja", ileTemu(new Date(p.updated_at))]);
  karta.innerHTML = `
    <div class="kz-gora">
      <span class="numer" style="background:${kolor}">${esc(nr)}</span>
      <strong>Zawodnik nr ${esc(nr)}</strong>
      <button type="button" class="kz-zamknij" aria-label="Zamknij szczegóły">✕</button>
    </div>
    <div class="pasek"><span style="width:${pct.toFixed(1)}%;background:${kolor}"></span></div>
    <dl>${wiersze.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
    ${meta ? `<p class="kz-meta">${meta}</p>` : ""}
    ${meta && zostalo > 0 ? `<p class="kz-uwaga">Szacunek przy obecnym średnim tempie – na trasie wszystko może się zmienić.</p>` : ""}`;
  karta.hidden = false;
}

function wybierz(nr) {
  wybrany = wybrany === nr ? null : nr;
  rysuj(ostatni, trybPrzyklad);
  if (wybrany) $("karta-zawodnika").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function obsluzWybor(e) {
  if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
  const el = e.target.closest("[data-nr]");
  if (!el) return;
  e.preventDefault();
  wybierz(el.getAttribute("data-nr"));
}

function pokazPusto(tekst) {
  rysuj([], false);
  $("pusto-tekst").textContent = tekst;
  $("pusto").hidden = false;
}

async function pobierz() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/list_challenge_progress`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function odswiez() {
  const status = $("status");
  if (trybPrzyklad) {
    $("pusto").hidden = true;
    status.textContent = "Przykład";
    status.className = "na-zywo przyklad";
    rysuj(PRZYKLAD.map((p) => ({ ...p, updated_at: new Date(Date.now() - p.minut_temu * 60000).toISOString() })), true);
    return;
  }
  try {
    const dane = await pobierz();
    const uczestnicy = Array.isArray(dane.participants) ? dane.participants : [];
    if (!dane.visible || !uczestnicy.length) {
      status.textContent = "Wkrótce na żywo";
      status.className = "na-zywo czeka";
      pokazPusto(dane.visible
        ? "Zawodnicy pojawią się tutaj po starcie wyzwania."
        : "Lista zawodników pojawi się tutaj, gdy wyzwanie wystartuje.");
      return;
    }
    $("pusto").hidden = true;
    status.textContent = "Na żywo";
    status.className = "na-zywo";
    rysuj(uczestnicy, false);
  } catch (e) {
    status.textContent = "Brak połączenia";
    status.className = "na-zywo blad";
    pokazPusto("Nie udało się pobrać danych. Spróbujemy ponownie za minutę.");
  }
}

rysujTrase();
rysujPartnerow();
$("przyklad").addEventListener("click", () => { trybPrzyklad = true; odswiez(); });
["punkty", "lista"].forEach((id) => { $(id).addEventListener("click", obsluzWybor); $(id).addEventListener("keydown", obsluzWybor); });
$("karta-zawodnika").addEventListener("click", (e) => { if (e.target.closest(".kz-zamknij")) { wybrany = null; rysuj(ostatni, trybPrzyklad); } });
if (new URLSearchParams(location.search).has("przyklad")) trybPrzyklad = true;
odswiez();
timer = setInterval(() => { if (!document.hidden) odswiez(); }, ODSWIEZ_MS);
document.addEventListener("visibilitychange", () => { if (!document.hidden) odswiez(); });
