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

// ---------- teksty PL / EN / DE ----------
const T = {
  pl: {
    _title: "Polska Adventure Ultra na żywo – TrasaLive",
    _desc: "Śledź Polska Adventure Ultra na żywo: 4000 km dookoła Polski biegiem, rowerem i kajakiem. Postęp zawodników, kilometry i miejsce na trasie.",
    laczenie: "Łączenie…",
    etykieta: "Wyzwanie na żywo",
    logoAlt: "Logo Polska Adventure Ultra",
    opis: "4000 km dookoła Polski — biegiem, rowerem i kajakiem. Start i meta w Lublinie.",
    mapaAria: "Mapa trasy",
    mapaSvgAria: "Schematyczna trasa dookoła Polski z pozycjami zawodników",
    przypis: "Kliknij kropkę zawodnika albo jego nazwę na liście, aby zobaczyć szczegóły. Trasa schematyczna. Położenie zawodnika jest wyliczane z przebytych kilometrów, nie z GPS.",
    zawodnicy: "Zawodnicy",
    zobaczPrzyklad: "Zobacz przykład",
    filmTytul: "Poznaj wyzwanie w 80 sekund",
    filmOpis: "Krótki film o trasie, etapach i tym, jak dołączyć.",
    filmBtn: "▶ Obejrzyj na YouTube",
    kanalBtn: "Nasz kanał",
    filmId: "saA_821Nrpw",
    apkaTytul: "Aplikacja Polska Adventure Ultra",
    apkaOpis: "Treningi, trasy, nawigacja i wyzwanie PAU w telefonie.",
    apkaPin: "Pierwsze uruchomienie: wpisz PIN <strong>1234</strong> – potem możesz go zmienić w aplikacji („Zmień PIN”).",
    android: "Telefon z Androidem",
    googlePlay: "▶ Pobierz z Google Play",
    wPrzegladarce: "Otwórz w przeglądarce",
    bezInstalacji: "Bez instalacji – działa od razu w Chrome.",
    ios: "Otwórz w Safari → przycisk Udostępnij → „Do ekranu początk.” – ikonka PAU pojawi się na ekranie.",
    partnerzy: "Partnerzy wyzwania",
    dolacz: "Miejsce dla Twojej marki →",
    aplikacjaPau: "Aplikacja PAU",
    prawa: "© 2026 TrasaLive. Wszelkie prawa zastrzeżone.",
    przedChwila: "przed chwilą",
    minTemu: (n) => `${n} min temu`,
    godzTemu: (n) => `${n} godz. temu`,
    wczoraj: "wczoraj",
    dniTemu: (n) => `${n} dni temu`,
    bieg: "Bieg", rower: "Rower", kajak: "Kajak",
    dzienN: (n) => `dzień ${n}`,
    zawodnikNr: (nr) => `Zawodnik nr ${nr}`,
    szczegolyAria: (nr) => `Pokaż szczegóły zawodnika nr ${nr}`,
    numerStartowy: "Numer startowy",
    punktAria: (nr) => `Zawodnik nr ${nr} – pokaż szczegóły`,
    punktTitle: (nr, km) => `Nr ${nr} – ${km} km (kliknij po szczegóły)`,
    zawodnikow: "zawodników",
    kmRazem: "km razem",
    uwagaPrzyklad: "To dane przykładowe — tak będzie wyglądać ta strona w trakcie wyzwania.",
    ukryjPrzyklad: "Ukryj przykład",
    miejsce: "Miejsce",
    zZ: (a, b) => `${a} z ${b}`,
    przebyte: "Przebyte",
    kmZ: (km, tot, pct) => `${km} km z ${tot} (${pct}%)`,
    dzienWyprawy: "Dzień wyprawy",
    srednio: "Średnio",
    kmDziennie: (km) => `${km} km dziennie`,
    strata: "Strata do lidera",
    doMety: "Do mety",
    naMecie: "🏁 Na mecie!",
    meta: (data, dni) => `Szacowana meta: <strong>${data}</strong> (za ${dni === 1 ? "1 dzień" : `${dni} dni`})`,
    aktualizacja: "Ostatnia aktualizacja",
    zamknij: "Zamknij szczegóły",
    kzUwaga: "Szacunek przy obecnym średnim tempie – na trasie wszystko może się zmienić.",
    sPrzyklad: "Przykład",
    sWkrotce: "Wkrótce na żywo",
    poStarcie: "Zawodnicy pojawią się tutaj po starcie wyzwania.",
    gdyWystartuje: "Lista zawodników pojawi się tutaj, gdy wyzwanie wystartuje.",
    sNaZywo: "Na żywo",
    sBrak: "Brak połączenia",
    blad: "Nie udało się pobrać danych. Spróbujemy ponownie za minutę.",
  },
  en: {
    _title: "Polska Adventure Ultra live – TrasaLive",
    _desc: "Follow Polska Adventure Ultra live: 4,000 km around Poland by running, cycling and kayaking. Athletes' progress, distance and position on the route.",
    laczenie: "Connecting…",
    etykieta: "Live challenge",
    logoAlt: "Polska Adventure Ultra logo",
    opis: "4,000 km around Poland — running, cycling and kayaking. Start and finish in Lublin.",
    mapaAria: "Route map",
    mapaSvgAria: "Schematic route around Poland with athletes' positions",
    przypis: "Tap an athlete's dot or their name in the list to see details. Schematic route: positions are calculated from distance covered, not from GPS.",
    zawodnicy: "Athletes",
    zobaczPrzyklad: "See an example",
    filmTytul: "The challenge in 80 seconds",
    filmOpis: "A short film about the route, the stages and how to join.",
    filmBtn: "▶ Watch on YouTube",
    kanalBtn: "Our channel",
    filmId: "1wfNUMyh0xw",
    apkaTytul: "Polska Adventure Ultra app",
    apkaOpis: "Training, routes, navigation and the PAU challenge on your phone.",
    apkaPin: "First launch: enter PIN <strong>1234</strong> – you can change it later in the app.",
    android: "Android phone",
    googlePlay: "▶ Get it on Google Play",
    wPrzegladarce: "Open in your browser",
    bezInstalacji: "No installation – works right away in Chrome.",
    ios: "Open in Safari → Share button → “Add to Home Screen” – the PAU icon will appear on your screen.",
    partnerzy: "Challenge partners",
    dolacz: "Room for your brand →",
    aplikacjaPau: "PAU app",
    prawa: "© 2026 TrasaLive. All rights reserved.",
    przedChwila: "just now",
    minTemu: (n) => `${n} min ago`,
    godzTemu: (n) => `${n} h ago`,
    wczoraj: "yesterday",
    dniTemu: (n) => `${n} days ago`,
    bieg: "Run", rower: "Bike", kajak: "Kayak",
    dzienN: (n) => `day ${n}`,
    zawodnikNr: (nr) => `Athlete #${nr}`,
    szczegolyAria: (nr) => `Show details for athlete #${nr}`,
    numerStartowy: "Bib number",
    punktAria: (nr) => `Athlete #${nr} – show details`,
    punktTitle: (nr, km) => `#${nr} – ${km} km (tap for details)`,
    zawodnikow: "athletes",
    kmRazem: "km in total",
    uwagaPrzyklad: "This is sample data — this is how the page will look during the challenge.",
    ukryjPrzyklad: "Hide example",
    miejsce: "Position",
    zZ: (a, b) => `${a} of ${b}`,
    przebyte: "Covered",
    kmZ: (km, tot, pct) => `${km} km of ${tot} (${pct}%)`,
    dzienWyprawy: "Day of the expedition",
    srednio: "Average",
    kmDziennie: (km) => `${km} km per day`,
    strata: "Behind the leader",
    doMety: "To the finish",
    naMecie: "🏁 Finished!",
    meta: (data, dni) => `Estimated finish: <strong>${data}</strong> (in ${dni === 1 ? "1 day" : `${dni} days`})`,
    aktualizacja: "Last update",
    zamknij: "Close details",
    kzUwaga: "Estimate based on the current average pace – anything can happen on the route.",
    sPrzyklad: "Example",
    sWkrotce: "Live soon",
    poStarcie: "Athletes will appear here once the challenge starts.",
    gdyWystartuje: "The list of athletes will appear here when the challenge starts.",
    sNaZywo: "Live",
    sBrak: "No connection",
    blad: "Couldn't load the data. We'll try again in a minute.",
  },
  de: {
    _title: "Polska Adventure Ultra live – TrasaLive",
    _desc: "Verfolge Polska Adventure Ultra live: 4.000 km rund um Polen – laufend, mit dem Rad und im Kajak. Fortschritt, Kilometer und Position der Teilnehmer.",
    laczenie: "Verbinde…",
    etykieta: "Live-Challenge",
    logoAlt: "Logo Polska Adventure Ultra",
    opis: "4.000 km rund um Polen — laufend, mit dem Rad und im Kajak. Start und Ziel in Lublin.",
    mapaAria: "Streckenkarte",
    mapaSvgAria: "Schematische Strecke rund um Polen mit den Positionen der Teilnehmer",
    przypis: "Tippe auf den Punkt eines Teilnehmers oder seinen Namen in der Liste, um Details zu sehen. Schematische Strecke: Die Position wird aus den zurückgelegten Kilometern berechnet, nicht per GPS.",
    zawodnicy: "Teilnehmer",
    zobaczPrzyklad: "Beispiel ansehen",
    filmTytul: "Die Challenge in 80 Sekunden",
    filmOpis: "Ein kurzer Film über die Strecke, die Etappen und wie du mitmachen kannst.",
    filmBtn: "▶ Auf YouTube ansehen",
    kanalBtn: "Unser Kanal",
    filmId: "xSw-1OdF-ZY",
    apkaTytul: "App Polska Adventure Ultra",
    apkaOpis: "Training, Routen, Navigation und die PAU-Challenge auf dem Smartphone.",
    apkaPin: "Beim ersten Start: PIN <strong>1234</strong> eingeben – danach kannst du sie in der App ändern.",
    android: "Android-Smartphone",
    googlePlay: "▶ Bei Google Play laden",
    wPrzegladarce: "Im Browser öffnen",
    bezInstalacji: "Ohne Installation – läuft sofort in Chrome.",
    ios: "In Safari öffnen → Teilen → „Zum Home-Bildschirm“ – das PAU-Symbol erscheint auf deinem Bildschirm.",
    partnerzy: "Partner der Challenge",
    dolacz: "Platz für deine Marke →",
    aplikacjaPau: "PAU-App",
    prawa: "© 2026 TrasaLive. Alle Rechte vorbehalten.",
    przedChwila: "gerade eben",
    minTemu: (n) => `vor ${n} Min.`,
    godzTemu: (n) => `vor ${n} Std.`,
    wczoraj: "gestern",
    dniTemu: (n) => `vor ${n} Tagen`,
    bieg: "Laufen", rower: "Rad", kajak: "Kajak",
    dzienN: (n) => `Tag ${n}`,
    zawodnikNr: (nr) => `Teilnehmer Nr. ${nr}`,
    szczegolyAria: (nr) => `Details zu Teilnehmer Nr. ${nr} anzeigen`,
    numerStartowy: "Startnummer",
    punktAria: (nr) => `Teilnehmer Nr. ${nr} – Details anzeigen`,
    punktTitle: (nr, km) => `Nr. ${nr} – ${km} km (für Details antippen)`,
    zawodnikow: "Teilnehmer",
    kmRazem: "km insgesamt",
    uwagaPrzyklad: "Das sind Beispieldaten — so wird die Seite während der Challenge aussehen.",
    ukryjPrzyklad: "Beispiel ausblenden",
    miejsce: "Platz",
    zZ: (a, b) => `${a} von ${b}`,
    przebyte: "Zurückgelegt",
    kmZ: (km, tot, pct) => `${km} km von ${tot} (${pct} %)`,
    dzienWyprawy: "Tag der Expedition",
    srednio: "Durchschnitt",
    kmDziennie: (km) => `${km} km pro Tag`,
    strata: "Rückstand zum Führenden",
    doMety: "Bis zum Ziel",
    naMecie: "🏁 Im Ziel!",
    meta: (data, dni) => `Voraussichtliche Ankunft: <strong>${data}</strong> (in ${dni === 1 ? "1 Tag" : `${dni} Tagen`})`,
    aktualizacja: "Letzte Aktualisierung",
    zamknij: "Details schließen",
    kzUwaga: "Schätzung beim aktuellen Durchschnittstempo – unterwegs kann sich alles ändern.",
    sPrzyklad: "Beispiel",
    sWkrotce: "Bald live",
    poStarcie: "Die Teilnehmer erscheinen hier nach dem Start der Challenge.",
    gdyWystartuje: "Die Teilnehmerliste erscheint hier, sobald die Challenge startet.",
    sNaZywo: "Live",
    sBrak: "Keine Verbindung",
    blad: "Die Daten konnten nicht geladen werden. Neuer Versuch in einer Minute.",
  },
};
const LOCALE = { pl: "pl-PL", en: "en-GB", de: "de-DE" };
// Zwykła funkcja (hoisting): wywołania wewnątrz rysuj() i odswiez() działają, zanim jezyk zostanie ustawiony niżej.
function tr(k, ...a) {
  const l = jezyk ? jezyk.lang() : "pl";
  const v = k in T[l] ? T[l][k] : T.pl[k];
  return typeof v === "function" ? v(...a) : v;
}
const loc = () => LOCALE[jezyk ? jezyk.lang() : "pl"];

const dniTemu = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
// Dane przykładowe – wyraźnie oznaczone, tylko po kliknięciu „Zobacz przykład”.
const PRZYKLAD = [
  { bib: 12, start: dniTemu(9), km_bieg: 612.4, km_rower: 1480.2, km_kajak: 96.0, minut_temu: 18 },
  { bib: 7, start: dniTemu(9), km_bieg: 540.0, km_rower: 1210.7, km_kajak: 0, minut_temu: 95 },
  { bib: 23, start: dniTemu(7), km_bieg: 288.3, km_rower: 702.5, km_kajak: 41.2, minut_temu: 60 * 7 },
];

const $ = (id) => document.getElementById(id);
const KOLORY = ["#ff6a3d", "#ffd23d", "#5ec8ff", "#9be36a", "#e58cff", "#ff9fb0"];
let jezyk = null;        // ustawiany na końcu pliku (TLJezyk z ../jezyk.js)
let trybPrzyklad = false;
let wybrany = null;      // numer startowy wybranego zawodnika (karta pod mapą)
let ostatni = [];        // ostatnio narysowani zawodnicy (posortowani)
let ostatniStan = null;  // ostatni komunikat (status + pusta lista) – odświeżany po zmianie języka
let timer = null;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fmtKm(km) {
  return km.toLocaleString(loc(), { maximumFractionDigits: km < 100 ? 1 : 0 });
}

const fmtPct = (pct) => pct.toLocaleString(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function ileTemu(date) {
  const min = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (min < 2) return tr("przedChwila");
  if (min < 60) return tr("minTemu", min);
  const h = Math.round(min / 60);
  if (h < 24) return tr("godzTemu", h);
  const d = Math.round(h / 24);
  return d === 1 ? tr("wczoraj") : tr("dniTemu", d);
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
    const nr = esc(numer(p, i));
    const czesci = [[tr("bieg"), p.km_bieg], [tr("rower"), p.km_rower], [tr("kajak"), p.km_kajak]]
      .filter(([, v]) => Number(v) > 0).map(([n, v]) => `${n} ${fmtKm(Number(v))}`).join(" · ");
    return `<li data-nr="${nr}" tabindex="0" role="button" aria-label="${esc(tr("szczegolyAria", nr))}"${numer(p, i) === wybrany ? ' class="wybrany"' : ""}>
      <span class="miejsce">${i + 1}.</span>
      <span class="numer" style="background:${kolor}" title="${esc(tr("numerStartowy"))}">${nr}</span>
      <div class="dane">
        <div class="wiersz"><strong>${esc(tr("zawodnikNr", nr))}</strong><span class="km">${fmtKm(km)} km</span></div>
        <div class="pasek"><span style="width:${pct.toFixed(1)}%;background:${kolor}"></span></div>
        <div class="szczegoly">${fmtPct(pct)}%${czesci ? " · " + czesci : ""}${dzien ? ` · ${tr("dzienN", dzien)}` : ""}${kiedy ? ` · ${kiedy}` : ""}</div>
      </div>
    </li>`;
  }).join("");

  // Pozycja na trasie = ułamek przebytych km (trasa schematyczna, bez GPS).
  punkty.innerHTML = posortowani.map((p, i) => {
    const frac = Math.min(1, sumaKm(p) / CHALLENGE_KM);
    const pt = trasa.getPointAtLength(frac * dl);
    const kolor = KOLORY[i % KOLORY.length];
    const nr = numer(p, i);
    return `<g class="zawodnik${nr === wybrany ? " wybrany" : ""}" data-nr="${esc(nr)}" tabindex="0" role="button" aria-label="${esc(tr("punktAria", nr))}"><title>${esc(tr("punktTitle", nr, fmtKm(sumaKm(p))))}</title>
      <circle class="pole" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="11"/>
      <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${nr === wybrany ? 7.5 : 5.5}" fill="${kolor}"/>
      <text x="${(pt.x + 8).toFixed(1)}" y="${(pt.y - 6).toFixed(1)}">${esc(nr)}</text></g>`;
  }).join("");

  const razem = posortowani.reduce((s, p) => s + sumaKm(p), 0);
  $("podsumowanie").innerHTML = posortowani.length
    ? `<div><span>${posortowani.length}</span>${tr("zawodnikow")}</div><div><span>${fmtKm(razem)}</span>${tr("kmRazem")}</div>` +
      (przyklad ? `<p class="uwaga">${tr("uwagaPrzyklad")} <button type="button" id="koniec-przykladu">${tr("ukryjPrzyklad")}</button></p>` : "")
    : "";
  const koniec = $("koniec-przykladu");
  if (koniec) koniec.addEventListener("click", () => { trybPrzyklad = false; wybrany = null; odswiez(); });
  ostatni = posortowani;
  rysujKarte();
}

const fmtData = (d) => d.toLocaleDateString(loc(), { day: "numeric", month: "long" });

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
  wiersze.push([tr("miejsce"), tr("zZ", i + 1, ostatni.length)]);
  wiersze.push([tr("przebyte"), tr("kmZ", fmtKm(km), fmtKm(CHALLENGE_KM), fmtPct(pct))]);
  [["🏃 " + tr("bieg"), p.km_bieg], ["🚴 " + tr("rower"), p.km_rower], ["🛶 " + tr("kajak"), p.km_kajak]]
    .forEach(([n, v]) => wiersze.push([n, `${fmtKm(Number(v) || 0)} km`]));
  if (dzien) wiersze.push([tr("dzienWyprawy"), String(dzien)]);
  if (naDzien) wiersze.push([tr("srednio"), tr("kmDziennie", fmtKm(naDzien))]);
  if (i > 0) wiersze.push([tr("strata"), `${fmtKm(lider - km)} km`]);
  let meta = "";
  if (zostalo <= 0) meta = tr("naMecie");
  else {
    wiersze.push([tr("doMety"), `${fmtKm(zostalo)} km`]);
    if (naDzien > 0) {
      const dni = Math.ceil(zostalo / naDzien);
      meta = tr("meta", fmtData(new Date(Date.now() + dni * 864e5)), dni);
    }
  }
  if (p.updated_at) wiersze.push([tr("aktualizacja"), ileTemu(new Date(p.updated_at))]);
  karta.innerHTML = `
    <div class="kz-gora">
      <span class="numer" style="background:${kolor}">${esc(nr)}</span>
      <strong>${esc(tr("zawodnikNr", nr))}</strong>
      <button type="button" class="kz-zamknij" aria-label="${esc(tr("zamknij"))}">✕</button>
    </div>
    <div class="pasek"><span style="width:${pct.toFixed(1)}%;background:${kolor}"></span></div>
    <dl>${wiersze.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>
    ${meta ? `<p class="kz-meta">${meta}</p>` : ""}
    ${meta && zostalo > 0 ? `<p class="kz-uwaga">${tr("kzUwaga")}</p>` : ""}`;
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

// Status w nagłówku + komunikat przy pustej liście (klucze tekstów, żeby zmiana języka je przetłumaczyła).
function ustawStan(statusKlucz, klasa, pustoKlucz) {
  ostatniStan = { statusKlucz, klasa, pustoKlucz };
  const status = $("status");
  status.textContent = tr(statusKlucz);
  status.className = "na-zywo" + (klasa ? " " + klasa : "");
  if (pustoKlucz) {
    rysuj([], false);
    $("pusto-tekst").textContent = tr(pustoKlucz);
    $("pusto").hidden = false;
  } else {
    $("pusto").hidden = true;
  }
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

let ostatniUczestnicy = null; // ostatnie dane z bazy – do przerysowania po zmianie języka bez pobierania

async function odswiez() {
  if (trybPrzyklad) {
    ustawStan("sPrzyklad", "przyklad", null);
    rysuj(PRZYKLAD.map((p) => ({ ...p, updated_at: new Date(Date.now() - p.minut_temu * 60000).toISOString() })), true);
    return;
  }
  try {
    const dane = await pobierz();
    const uczestnicy = Array.isArray(dane.participants) ? dane.participants : [];
    if (!dane.visible || !uczestnicy.length) {
      ostatniUczestnicy = null;
      ustawStan("sWkrotce", "czeka", dane.visible ? "poStarcie" : "gdyWystartuje");
      return;
    }
    ostatniUczestnicy = uczestnicy;
    ustawStan("sNaZywo", "", null);
    rysuj(uczestnicy, false);
  } catch (e) {
    ostatniUczestnicy = null;
    ustawStan("sBrak", "blad", "blad");
  }
}

// Po zmianie języka: przetłumacz status i przerysuj to, co już jest na ekranie (bez nowego zapytania do bazy).
function poZmianieJezyka(lang) {
  $("film").href = "https://www.youtube.com/watch?v=" + T[lang].filmId; // film w wybranym języku
  if (!ostatniStan) return; // pierwsze ustawienie – dane jeszcze się wczytują
  const { statusKlucz, klasa, pustoKlucz } = ostatniStan;
  if (trybPrzyklad) { odswiez(); return; }
  ustawStan(statusKlucz, klasa, pustoKlucz);
  if (!pustoKlucz && ostatniUczestnicy) rysuj(ostatniUczestnicy, false);
}

jezyk = TLJezyk(T, poZmianieJezyka);
rysujTrase();
rysujPartnerow();
$("przyklad").addEventListener("click", () => { trybPrzyklad = true; odswiez(); });
["punkty", "lista"].forEach((id) => { $(id).addEventListener("click", obsluzWybor); $(id).addEventListener("keydown", obsluzWybor); });
$("karta-zawodnika").addEventListener("click", (e) => { if (e.target.closest(".kz-zamknij")) { wybrany = null; rysuj(ostatni, trybPrzyklad); } });
if (new URLSearchParams(location.search).has("przyklad")) trybPrzyklad = true;
odswiez();
timer = setInterval(() => { if (!document.hidden) odswiez(); }, ODSWIEZ_MS);
document.addEventListener("visibilitychange", () => { if (!document.hidden) odswiez(); });
