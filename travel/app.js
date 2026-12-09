"use strict";
// PAU Travel – DEMO. Wszystko trzymane tylko w pamięci karty (po odświeżeniu znika). Pełna wersja: zapis w telefonie + konto do udostępniania.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let lang = (navigator.language || "pl").slice(0, 2);
if (!T[lang]) lang = "en";
const t = (k) => (k in T[lang] ? T[lang][k] : T.en[k] ?? T.pl[k] ?? k);

const state = { trip: null, track: [], entries: [], places: [], pending: [], watch: null, pos: null, share: "friends" };
const DEFAULT = [52.0, 19.4];

// ---------- język ----------
function applyLang() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
  $("odys").hidden = lang !== "pl";
  $("lang").value = lang;
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll("[data-ph]").forEach((el) => { el.placeholder = t(el.dataset.ph); });
  if (state.watch !== null) $("recBtn").textContent = t("stop");
  fillCountries(); renderEntries(); renderStats(); renderStory(); updateTools();
}
$("lang").addEventListener("change", (e) => { lang = e.target.value; applyLang(); });

// ---------- zakładki ----------
const maps = {};
$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("on", x === b));
  document.querySelectorAll(".tab").forEach((s) => { s.hidden = s.id !== "tab-" + b.dataset.tab; });
  if (b.dataset.tab === "story") renderStory();
  if (b.dataset.tab === "places") initPlaces();
  if (b.dataset.tab === "tools") updateTools();
  setTimeout(() => Object.values(maps).forEach((m) => m.invalidateSize()), 50);
  window.scrollTo(0, 0);
});

// ---------- mapy ----------
function makeMap(id, center, zoom) {
  const m = L.map(id, { zoomControl: true, attributionControl: true }).setView(center || DEFAULT, zoom || 6);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
  maps[id] = m; return m;
}
const pin = (name) => L.divIcon({ className: "pin3d", html: ICONS.tile(name), iconSize: [30, 30], iconAnchor: [15, 28] });

// ---------- położenie ----------
function getPos() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error("no geo"));
    navigator.geolocation.getCurrentPosition((p) => { state.pos = [p.coords.latitude, p.coords.longitude]; res(state.pos); }, rej, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}
function dist(a, b) {
  const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const km = () => state.track.reduce((s, p, i) => (i ? s + dist(state.track[i - 1], p) : 0), 0);

$("quick").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) document.querySelector(`#tabs button[data-tab="${b.dataset.go}"]`).click(); });

// ---------- PODRÓŻ ----------
let tripMap, trackLine;
$("startTrip").addEventListener("click", async () => {
  $("startMsg").textContent = "";
  state.trip = { name: $("tripName").value.trim() || t("myTrip"), start: Date.now() };
  $("tripStart").hidden = true; $("quick").hidden = true; $("tripBody").hidden = false; $("tripTitle").textContent = state.trip.name;
  tripMap = makeMap("tripMap");
  trackLine = L.polyline([], { color: "#e0592a", weight: 5 }).addTo(tripMap);
  try { const p = await getPos(); tripMap.setView(p, 14); } catch { /* zostaje widok domyślny */ }
  renderStats();
});
$("recBtn").addEventListener("click", () => {
  const b = $("recBtn");
  if (state.watch !== null) { navigator.geolocation.clearWatch(state.watch); state.watch = null; b.textContent = t("rec"); b.classList.remove("rec"); return; }
  if (!navigator.geolocation) return msg("tripMsg", t("locErr"), true);
  state.watch = navigator.geolocation.watchPosition((p) => {
    const pt = [p.coords.latitude, p.coords.longitude]; state.pos = pt;
    const last = state.track[state.track.length - 1];
    if (!last || dist(last, pt) > 0.01) { state.track.push(pt); trackLine.addLatLng(pt); tripMap.panTo(pt); renderStats(); }
  }, () => msg("tripMsg", t("locErr"), true), { enableHighAccuracy: true });
  b.textContent = t("stop"); b.classList.add("rec");
});
$("photos").addEventListener("change", (e) => {
  for (const f of e.target.files) state.pending.push(URL.createObjectURL(f));
  $("thumbs").innerHTML = state.pending.map((u) => `<img src="${u}" alt="">`).join("");
  e.target.value = "";
});
$("addEntry").addEventListener("click", async () => {
  const note = $("note").value.trim();
  if (!note && !state.pending.length) return msg("tripMsg", t("noEntries"), true);
  let pos = state.pos;
  if (!pos) { msg("tripMsg", t("locWait")); try { pos = await getPos(); } catch { pos = tripMap ? [tripMap.getCenter().lat, tripMap.getCenter().lng] : DEFAULT; } }
  const e = { note, pics: state.pending.slice(), pos, at: Date.now() };
  state.entries.push(e); state.pending = [];
  $("note").value = ""; $("thumbs").innerHTML = ""; msg("tripMsg", "✓");
  L.marker(pos, { icon: pin(e.pics.length ? "camera" : "note") }).addTo(tripMap);
  renderEntries(); renderStats();
});
function renderStats() {
  if (!state.trip) return;
  $("tripStats").textContent = `${km().toFixed(1)} ${t("km")} · ${state.entries.length} ${t("entries")}`;
}
const fmt = (ms) => new Date(ms).toLocaleString(lang === "zh" ? "zh-CN" : lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
function entryHtml(e) {
  return `<p class="when">${esc(fmt(e.at))}</p>${e.note ? `<p>${esc(e.note)}</p>` : ""}${e.pics.length ? `<div class="pics">${e.pics.map((u) => `<img src="${u}" alt="">`).join("")}</div>` : ""}`;
}
function renderEntries() {
  if (!state.trip) return;
  $("entries").innerHTML = state.entries.length ? state.entries.slice().reverse().map((e) => `<li>${entryHtml(e)}</li>`).join("") : `<li class="empty">${esc(t("noEntries"))}</li>`;
}

// ---------- RELACJA (powstaje sama) ----------
let storyMap;
function renderStory() {
  const has = state.trip && (state.entries.length || state.track.length > 1);
  $("storyEmpty").hidden = !!has; $("story").hidden = !has;
  if (!has) return;
  $("storyTitle").textContent = state.trip.name;
  $("storyStats").textContent = `${km().toFixed(1)} ${t("km")} · ${state.entries.length} ${t("entries")}`;
  const days = {};
  state.entries.forEach((e) => { const d = new Date(e.at).toDateString(); (days[d] = days[d] || []).push(e); });
  $("storyDays").innerHTML = Object.values(days).map((list, i) => {
    const label = lang === "zh" ? `${t("day")} ${i + 1} 天` : `${t("day")} ${i + 1}`;
    return `<div class="day"><h3>${esc(label)}</h3>${list.map((e) => `<div class="item">${entryHtml(e)}</div>`).join("")}</div>`;
  }).join("");
  if (!storyMap) storyMap = makeMap("storyMap"); else storyMap.eachLayer((l) => { if (!(l instanceof L.TileLayer)) storyMap.removeLayer(l); });
  const pts = state.track.concat(state.entries.map((e) => e.pos));
  if (state.track.length > 1) L.polyline(state.track, { color: "#e0592a", weight: 5 }).addTo(storyMap);
  state.entries.forEach((e, i) => L.marker(e.pos, { icon: pin(e.pics.length ? "camera" : "note") }).addTo(storyMap).bindPopup(esc(e.note || "#" + (i + 1))));
  setTimeout(() => { storyMap.invalidateSize(); if (pts.length) storyMap.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 15 }); }, 60);
}
$("shareSeg").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  state.share = b.dataset.v; [...$("shareSeg").children].forEach((x) => x.classList.toggle("on", x === b));
});

// ---------- MIEJSCA ----------
let placesMap;
const PLACE_ICON = { view: "mountain", food: "food", sleep: "bed", water: "drop", info: "info" };
async function initPlaces() {
  if (placesMap) return;
  placesMap = makeMap("placesMap");
  let c = state.pos;
  if (!c) { try { c = await getPos(); } catch { c = [51.2465, 22.5684]; } } // bez GPS: Lublin
  placesMap.setView(c, 13);
  // Przykładowe miejsca od „innych podróżników” – oznaczone jako przykład
  [["view", 0.006, 0.008, "Punkt widokowy"], ["food", -0.004, 0.003, "Lokalna kuchnia"], ["water", 0.002, -0.007, "Woda pitna"]].forEach(([k, dy, dx, n]) =>
    L.marker([c[0] + dy, c[1] + dx], { icon: pin(PLACE_ICON[k]) }).addTo(placesMap).bindPopup(`${esc(n)} <small>(${esc(t("example"))})</small>`));
}
$("addPlace").addEventListener("click", () => {
  if (!placesMap) return;
  const name = $("placeName").value.trim() || t("placeName"), k = $("placeType").value, c = placesMap.getCenter();
  L.marker(c, { icon: pin(PLACE_ICON[k]) }).addTo(placesMap).bindPopup(esc(name)).openPopup();
  $("placeName").value = "";
});

// ---------- BEZPIECZEŃSTWO ----------
const cn = (c) => c.n[lang] || c.n.en;
function fillCountries() {
  const sel = $("country"), cur = sel.value || guessCountry();
  sel.innerHTML = EMERGENCY.slice().sort((a, b) => cn(a).localeCompare(cn(b), lang)).map((c) => `<option value="${c.c}">${esc(cn(c))}</option>`).join("");
  sel.value = cur; $("country2").innerHTML = sel.innerHTML; showNumbers();
}
function guessCountry() {
  const reg = (navigator.language.split("-")[1] || "").toUpperCase();
  return EMERGENCY.some((c) => c.c === reg) ? reg : ({ zh: "CN", de: "DE", fr: "FR", it: "IT" }[lang] || "PL");
}
function showNumbers() {
  const c = EMERGENCY.find((x) => x.c === $("country").value) || EMERGENCY[0];
  $("sosBtn").href = "tel:" + c.g; $("sosNum").textContent = c.g;
  const tel = (n) => `<a href="tel:${n.replace(/\s/g, "")}">${esc(n)}</a>`;
  countryInfo(c.c);
  $("nums").innerHTML = [["gen", c.g], ["pol", c.p], ["amb", c.a], ["fire", c.f]].map(([k, n]) => `<dt>${esc(t(k))}</dt><dd>${tel(n)}</dd>`).join("") + (c.x ? `<dt>${esc(t("extra"))}</dt><dd>${esc(c.x.replace(/\{(\w+)\}/g, (_, k) => t("x" + k[0].toUpperCase() + k.slice(1))))}</dd>` : "");
}
$("country").addEventListener("change", showNumbers);
$("country2").addEventListener("change", () => { $("country").value = $("country2").value; showNumbers(); });
// waluta + zwroty dla kraju docelowego (bez pobierania kursów – kurs otwieramy w przeliczniku)
const HOME_CUR = { pl: "PLN", zh: "CNY", en: "EUR", de: "EUR", fr: "EUR", it: "EUR" };
function countryInfo(code) {
  $("country2").value = code;
  const cur = CURRENCY[code], home = HOME_CUR[lang] || "EUR";
  let name = cur; try { name = new Intl.DisplayNames([lang], { type: "currency" }).of(cur); } catch {}
  $("curCode").textContent = cur; $("curName").textContent = name;
  $("rateLink").hidden = cur === home;
  $("rateLink").href = `https://www.xe.com/currencyconverter/convert/?Amount=100&From=${home}&To=${cur}`;
  const ll = PHRASES[LOCAL_LANG[code]] ? LOCAL_LANG[code] : "en", ph = PHRASES[ll], mean = t("ph");
  const sl = SPEECH_LANG[ll] || "en-GB", canSpeak = "speechSynthesis" in window;
  $("phr").dataset.sl = sl;
  $("phr").innerHTML = ph.map((p, i) => { const [txt, say] = p.split("|");
    const btn = canSpeak ? `<button type="button" class="say" data-say="${esc(txt)}" aria-label="${esc(t("listen"))}" title="${esc(t("listen"))}">🔊</button>` : "";
    return `<dt>${esc(mean[i])}</dt><dd><span><b>${esc(txt)}</b>${say ? `<i>${esc(say)}</i>` : ""}</span>${btn}</dd>`; }).join("");
  $("phrHint").hidden = !canSpeak; $("phrMsg").textContent = "";
}
// wymowa: syntezator mowy wbudowany w telefon/przeglądarkę (nic nie wysyłamy)
function voiceFor(sl) {
  const vs = speechSynthesis.getVoices(), base = sl.split("-")[0];
  return vs.find((v) => v.lang.replace("_", "-") === sl) || vs.find((v) => v.lang.toLowerCase().startsWith(base)) || null;
}
if ("speechSynthesis" in window) speechSynthesis.getVoices();
$("phr").addEventListener("click", (e) => {
  const b = e.target.closest(".say"); if (!b) return;
  const sl = $("phr").dataset.sl, text = b.dataset.say.replace(/[…]/g, "").split(" / ")[0];
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = sl; u.rate = 0.8;
  const v = voiceFor(sl);
  if (v) u.voice = v;
  else if (speechSynthesis.getVoices().length) $("phrMsg").textContent = t("noVoice");
  document.querySelectorAll(".say.on").forEach((x) => x.classList.remove("on"));
  b.classList.add("on"); u.onend = u.onerror = () => b.classList.remove("on");
  speechSynthesis.speak(u);
});
// linki do mapy dla położenia
function mapLinks(p) {
  const la = p[0].toFixed(5), lo = p[1].toFixed(5);
  return { google: `https://www.google.com/maps?q=${la},${lo}`, osm: `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=16/${la}/${lo}` };
}
// wysyłka wiadomości przez telefon (SMS / komunikator) – nic nie idzie na nasz serwer
async function sendText(text, msgId, num) {
  if (num) { location.href = `sms:${num}?body=${encodeURIComponent(text)}`; msg(msgId, "✓"); return; }
  if (navigator.share) { try { await navigator.share({ text }); msg(msgId, "✓"); return; } catch (e) { if (e && e.name === "AbortError") { msg(msgId, ""); return; } } }
  try { await navigator.clipboard.writeText(text); msg(msgId, t("copied")); } catch { msg(msgId, text); }
}
$("shareLoc").addEventListener("click", async () => {
  msg("safeMsg", t("locWait"));
  let p; try { p = await getPos(); } catch { return msg("safeMsg", t("locErr"), true); }
  const m = mapLinks(p);
  sendText(`${t("here")}: ${m.google}\n(OpenStreetMap: ${m.osm})`, "safeMsg", $("contact").value.replace(/[^\d+]/g, ""));
});
// ---------- DAJ ZNAĆ BLISKIM (wyruszam / gdzie jestem / jestem na miejscu) ----------
document.querySelectorAll("[data-fam]").forEach((b) => b.addEventListener("click", async () => {
  const kind = b.dataset.fam, key = { start: "msgStart", here: "msgHere", arr: "msgArr" }[kind];
  const name = state.trip ? state.trip.name : t("myTrip");
  msg("famMsg", t("locWait"));
  let where;
  try { const m = mapLinks(await getPos()); where = m.google; } catch { where = t("msgNoLoc"); }
  sendText(`${t(key).replace("{n}", name)} ${where}`, "famMsg", $("contact").value.replace(/[^\d+]/g, ""));
}));

// ---------- PRZYDATNE ----------
function updateTools() {
  // linki zewnętrzne w języku wybranym przez użytkownika (nie wg przeglądarki)
  const hl = { zh: "zh-CN" }[lang] || lang;
  const p = state.pos, at = p ? `/@${p[0].toFixed(4)},${p[1].toFixed(4)},14z` : "";
  document.querySelectorAll("a[data-q]").forEach((a) => { a.href = `https://www.google.com/maps/search/${encodeURIComponent(a.dataset.q)}${at}?hl=${hl}`; });
  $("transitLink").href = `https://www.google.com/maps/dir/?api=1&travelmode=transit&hl=${hl}` + (p ? `&origin=${p[0]},${p[1]}` : "");
  $("translateLink").href = `https://translate.google.com/?hl=${hl}&sl=auto&tl=${hl}&op=translate`;
  $("esimLink").href = "https://www.airalo.com/" + ({ zh: "zh-CN", en: "" }[lang] ?? lang);
  // oficjalne źródła: numery, dokumenty, szczepienia – wg języka
  const EU = (l) => `https://europa.eu/youreurope/citizens/travel/entry-exit/index_${l}.htm`;
  const SRC = {
    pl: ["https://odyseusz.gov.pl/", "https://odyseusz.gov.pl/", EU("pl"), "https://www.gov.pl/web/gis/zdrowie-w-podrozy"],
    en: ["https://digital-strategy.ec.europa.eu/en/policies/112", EU("en"), "", "https://wwwnc.cdc.gov/travel/destinations/list"],
    zh: ["https://digital-strategy.ec.europa.eu/en/policies/112", "https://cs.mfa.gov.cn/", "", "https://wwwnc.cdc.gov/travel/destinations/list"],
    de: ["https://www.auswaertiges-amt.de/de/reiseundsicherheit", "https://www.auswaertiges-amt.de/de/reiseundsicherheit", EU("de"), "https://www.auswaertiges-amt.de/de/reiseundsicherheit/reise-gesundheit"],
    fr: ["https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/", "https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/", EU("fr"), "https://www.pasteur.fr/fr/votre-sante/voyages-et-sante/recommandations-sanitaires-par-pays"],
    it: ["https://www.viaggiaresicuri.it/", "https://www.viaggiaresicuri.it/", EU("it"), "https://www.viaggiaresicuri.it/"],
  }[lang] || [];
  const EHIC = (l) => `https://employment-social-affairs.ec.europa.eu/policies-and-activities/moving-working-europe/eu-social-security-coordination/european-health-insurance-card_${l}`;
  const NFZ = "https://www.nfz.gov.pl/dla-pacjenta/nasze-zdrowie-w-ue/leczenie-w-krajach-unii-europejskiej-i-efta/jak-wyrobic-karte-ekuz/";
  const [e1, e2] = lang === "pl" ? [NFZ, EHIC("pl")] : [EHIC({ zh: "en" }[lang] || lang), ""];
  $("ekuzLink").href = e1; $("ekuzLink2").href = e2 || "#"; $("ekuzLink2").hidden = !e2;
  ["numsLink", "docLink", "docLink2", "healthLink"].forEach((id, i) => { const el = $(id); el.href = SRC[i] || "#"; el.hidden = !SRC[i]; });
}

// ---------- zakup (demo) ----------
document.addEventListener("click", (e) => { if (e.target.closest(".buy-open")) $("buyDlg").showModal(); });
$("buyClose").addEventListener("click", () => $("buyDlg").close());

function msg(id, text, err) { const m = $(id); m.textContent = text; m.classList.toggle("err", !!err); }

// ---------- motyw jasny / ciemny (bez zapisywania – zgodnie z ustawieniem telefonu, przełącznik na tę wizytę) ----------
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("themeBtn").textContent = dark ? "☀️" : "🌙";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#070f22" : "#0b3d5c";
}
setTheme(matchMedia("(prefers-color-scheme: dark)").matches);
$("themeBtn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme !== "dark"));

ICONS.apply();
applyLang();
updateTools();
// #trip, #story, #places, #safe, #tools – otwiera zakładkę z adresu; #opinia – karta opinii (link do reklam)
const startTab = document.querySelector(`#tabs button[data-tab="${location.hash === "#opinia" ? "tools" : location.hash.slice(1)}"]`);
if (startTab) startTab.click();
if (location.hash === "#opinia") setTimeout(() => $("opinia").scrollIntoView({ block: "center" }), 300);

// ---------- aplikacja na telefon (PWA): ikonka, pełny ekran, offline – bez zapisywania danych użytkownika ----------
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
let installEvt = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; $("installBtn").hidden = false; });
$("installBtn").addEventListener("click", async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; $("installBtn").hidden = true; });
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) $("installCard").hidden = true;
addEventListener("appinstalled", () => { $("installCard").hidden = true; });

// ---------- zakończ i wyczyść (wersja darmowa): czyści wszystko na miejscu ----------
$("endTrip").addEventListener("click", () => {
  if (!confirm(t("endQ"))) return;
  if (state.watch !== null) { navigator.geolocation.clearWatch(state.watch); state.watch = null; }
  state.entries.forEach((e) => e.pics.forEach((u) => URL.revokeObjectURL(u)));
  state.pending.forEach((u) => URL.revokeObjectURL(u));
  state.trip = null; state.track = []; state.entries = []; state.pending = [];
  if (tripMap) { tripMap.remove(); tripMap = null; trackLine = null; }
  $("entries").innerHTML = ""; $("thumbs").innerHTML = ""; $("note").value = ""; $("tripMsg").textContent = "";
  $("photos").value = ""; $("tripName").value = "";
  const b = $("recBtn"); b.textContent = t("rec"); b.classList.remove("rec");
  $("tripBody").hidden = true; $("tripStart").hidden = false; $("quick").hidden = false;
  renderStory();
  window.scrollTo({ top: 0 });
  // bez window.close(): na Androidzie zostawia puste okno. Wstecz na pierwszym ekranie zamyka zainstalowaną apkę.
  msg("startMsg", t("endDone"));
});

// ---------- opinie: formularz → e-mail przez Web3Forms (osoba pisząca nie widzi adresu odbiorcy) ----------
// Klucz Web3Forms jest z założenia publiczny: pozwala tylko wysłać wiadomość na adres przypisany do klucza.
const FB_URL = "https://api.web3forms.com/submit";
const FB_KEY = "WEB3FORMS_KEY"; // ← klucz od Artura (web3forms.com, adres kontakt@zyskwfirmie.pl)
$("fbForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = $("fbText").value.trim();
  if ($("fbWeb").value) return; // pułapka na boty
  if (text.length < 3) { $("fbMsg").textContent = t("fbShort"); return; }
  $("fbSend").disabled = true;
  try {
    const about = $("fbAbout").value.trim();
    const res = await fetch(FB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: FB_KEY,
        subject: `PAU Travel – opinia [${lang.toUpperCase()}]`,
        from_name: "PAU Travel",
        "Język": lang.toUpperCase(),
        "Skąd / dokąd": about || "–",
        "Opinia": text,
        botcheck: "",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(res.status);
    $("fbForm").reset();
    $("fbMsg").textContent = t("fbThanks");
  } catch (_) {
    $("fbMsg").textContent = t("fbErr");
  } finally { $("fbSend").disabled = false; }
});
