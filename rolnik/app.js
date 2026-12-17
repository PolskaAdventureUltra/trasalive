"use strict";
// Rolnik – PAU: wszystkie dane tylko w localStorage tego urządzenia. Brak serwera i zapytań do internetu.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KEY = "pau-rolnik-v1";
const EMPTY = () => ({ v: 1, fields: [], ops: [], money: [], terms: [], hidden: [], lic: "", backupAt: "", changed: 0 });
let db = EMPTY(), lic = null, broken = false;

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const plus = (s, n) => { const [y, m, d] = s.split("-").map(Number); return iso(new Date(y, m - 1, d + n)); };
const days = (a, b) => { const u = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((u(b) - u(a)) / 864e5); };
const pl = (s) => (s ? s.split("-").reverse().join(".") : "");
const num = (s) => { const n = parseFloat(String(s ?? "").replace(/[\s ]/g, "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const fmt = (n, d = 2) => n.toLocaleString("pl-PL", { maximumFractionDigits: d });
const zl = (n) => n.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " zł";
const msg = (id, t, err) => { $(id).textContent = t; $(id).classList.toggle("err", !!err); };
const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s || "");
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------- zapis ----------
function clean(o) { // przyjmuje tylko proste pola tekstowe – także z wczytanej kopii
  const r = EMPTY(), str = (x) => (typeof x === "string" || typeof x === "number" ? String(x).slice(0, 2000) : "");
  for (const k of ["fields", "ops", "money", "terms"]) if (Array.isArray(o?.[k])) r[k] = o[k].filter((x) => x && typeof x === "object").map((x) => {
    const y = {}; for (const [a, b] of Object.entries(x)) if (/^[a-z]{1,12}$/i.test(a)) y[a] = str(b);
    if (!y.id) y.id = newId();
    return y;
  }).filter((x) => k === "fields" || isDate(x.date));
  if (Array.isArray(o?.hidden)) r.hidden = o.hidden.map(str);
  r.lic = str(o?.lic); r.backupAt = isDate(o?.backupAt) ? o.backupAt : ""; r.changed = Number(o?.changed) || 0;
  return r;
}
function load() { const raw = localStorage.getItem(KEY); if (raw) db = clean(JSON.parse(raw)); }
function save() {
  if (broken) { alert("Nie można odczytać wcześniejszych danych, więc niczego nie nadpisuję. Napisz na " + MAIL + "."); return false; }
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { alert("Telefon nie pozwolił zapisać danych. Sprawdź tryb prywatny i wolne miejsce."); return false; }
}

// ---------- formularze: [klucz, etykieta, typ, wymagane, podpowiedź] ----------
const fieldOpts = () => [["", "— bez pola —"], ...db.fields.map((f) => [f.id, f.name])];
const fname = (id) => db.fields.find((f) => f.id === id)?.name || "";
const FORMS = {
  pole: { t: "Pole", k: "fields", f: [["name", "Nazwa pola", "text", 1, "np. Za stodołą"], ["crop", "Uprawa", "crop"], ["area", "Powierzchnia (ha)", "num"], ["plot", "Nr działki / obręb", "text"], ["gps", "Położenie", "gps"], ["note", "Notatka", "long", 0, "np. dzierżawa do kiedy"]] },
  oprysk: { t: "Oprysk", k: "ops", f: [["date", "Data", "date", 1], ["field", "Pole", "field"], ["plot", "Lokalizacja (działka, obręb)", "text", 1], ["crop", "Uprawa", "crop", 1], ["eppo", "Kod EPPO uprawy (podpowiedź, sprawdź)", "text"], ["time", "Godzina rozpoczęcia (gdy wymaga jej etykieta)", "time"], ["bbch", "Faza BBCH (gdy wymaga jej etykieta)", "text"], ["product", "Pełna nazwa środka", "text", 1], ["permit", "Nr zezwolenia (z etykiety)", "text", 1], ["dose", "Dawka z jednostką", "text", 1, "np. 1,5 l/ha"], ["area", "Opryskana powierzchnia (ha)", "num", 1], ["reason", "Przyczyna zabiegu", "text", 1, "np. mszyce, chwasty"], ["wait", "Karencja z etykiety (dni)", "num"], ["note", "Uwagi", "long", 0, "np. pogoda, skuteczność"]] },
  praca: { t: "Praca w polu", k: "ops", f: [["date", "Data", "date", 1], ["kind", "Rodzaj", ["Siew / sadzenie", "Nawożenie", "Uprawa gleby", "Podlewanie", "Zbiór", "Przegląd maszyny", "Notatka"]], ["field", "Pole", "field"], ["what", "Co i ile", "text", 1, "np. saletra 200 kg/ha"], ["note", "Uwagi", "long"]] },
  koszt: { t: "Wydatek", k: "money", f: [["date", "Data", "date", 1], ["what", "Za co", "text", 1, "np. paliwo, nasiona"], ["sum", "Kwota (zł)", "num", 1], ["field", "Pole", "field"], ["note", "Notatka (nr faktury)", "text"]] },
  sprzedaz: { t: "Sprzedaż", k: "money", f: [["date", "Data", "date", 1], ["what", "Produkt", "text", 1], ["kg", "Ilość (kg)", "num"], ["sum", "Kwota razem (zł)", "num", 1], ["who", "Kupujący", "text"], ["due", "Termin zapłaty", "date"], ["paid", "Zapłacone?", ["tak", "nie"]], ["field", "Pole", "field"], ["note", "Notatka", "text"]] },
  termin: { t: "Własny termin", k: "terms", f: [["date", "Data", "date", 1], ["what", "Co", "text", 1, "np. OC ciągnika"]] },
};
let cur = null;
const count = () => db.ops.length + db.money.length;
function blocked(kind) {
  if (lic || kind === "termin") return false;
  return kind === "pole" ? db.fields.length >= LIMIT.fields : count() >= LIMIT.entries;
}
function openForm(kind, item) {
  if (!item && blocked(kind)) {
    go("wiecej"); msg("licMsg", "Darmowa wersja jest pełna. Twoje wpisy zostają: możesz je czytać, poprawiać i pobierać.", true); return;
  }
  const F = FORMS[kind], v = item || { date: today(), paid: "tak" };
  cur = { kind, id: item?.id };
  $("dlgT").textContent = (item ? "Popraw: " : "Dodaj: ") + F.t.toLowerCase();
  $("dlgF").innerHTML = F.f.map(([k, label, type, req, ph]) => {
    const id = "f-" + k, a = `id="${id}" name="${k}" ${ph ? `placeholder="${esc(ph)}"` : ""}`;
    const opts = type === "field" ? fieldOpts() : Array.isArray(type) ? type.map((x) => [x, x]) : null;
    let h;
    if (opts) h = `<select ${a}>${opts.map(([x, n]) => `<option value="${esc(x)}" ${x === (v[k] ?? "") ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
    else if (type === "long") h = `<textarea ${a} rows="2">${esc(v[k])}</textarea>`;
    else {
      const val = type === "num" ? String(v[k] ?? "").replace(".", ",") : v[k];
      h = `<input ${a} value="${esc(val)}" ${type === "date" || type === "time" ? `type="${type}"` : type === "num" ? 'inputmode="decimal"' : type === "crop" ? 'list="dl-crops"' : ""}>`;
    }
    if (type === "gps") h += `<button type="button" class="link" id="gpsBtn">Wpisz moje obecne położenie</button>`;
    return `<label for="${id}">${esc(label)}${req ? " *" : ""}</label>${h}`;
  }).join("");
  $("dlgDel").hidden = !item; msg("dlgMsg", ""); $("dlg").showModal(); $("dlg").scrollTop = 0;
}
$("dlgF").addEventListener("change", (e) => {
  if (e.target.name === "field" && cur.kind === "oprysk") { // dane z pola; powierzchnię można potem zmienić
    const f = db.fields.find((x) => x.id === e.target.value); if (!f) return;
    $("f-plot").value = f.plot || f.name; $("f-crop").value = f.crop || ""; $("f-area").value = (f.area || "").replace(".", ","); $("f-eppo").value = UPRAWY[f.crop] || "";
  }
  if (e.target.name === "crop" && $("f-eppo")) $("f-eppo").value = UPRAWY[e.target.value] || "";
});
$("dlgF").addEventListener("click", (e) => {
  if (e.target.id !== "gpsBtn") return;
  if (!navigator.geolocation) return msg("dlgMsg", "Telefon nie udostępnia położenia.", true);
  msg("dlgMsg", "Szukam położenia…");
  navigator.geolocation.getCurrentPosition((p) => { if ($("f-gps")) $("f-gps").value = p.coords.latitude.toFixed(5) + ", " + p.coords.longitude.toFixed(5); msg("dlgMsg", ""); },
    () => msg("dlgMsg", "Nie udało się odczytać położenia.", true), { enableHighAccuracy: true, timeout: 15000 });
});
$("dlgX").addEventListener("click", () => $("dlg").close());
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const F = FORMS[cur.kind], o = { id: cur.id || newId() };
  for (const [k, label, type, req] of F.f) {
    const val = $("f-" + k).value.trim();
    const bad = (req && !val) || (type === "num" && val && !/^[\d\s ]+([.,]\d+)?$/.test(val)) || (type === "date" && val && !isDate(val));
    if (bad) { msg("dlgMsg", `Sprawdź pole: ${label}`, true); $("f-" + k).focus(); return; }
    o[k] = type === "num" && val ? String(num(val)) : val;
  }
  if (F.k === "ops" || F.k === "money") o.type = cur.kind;
  const old = db[F.k];
  db[F.k] = cur.id ? old.map((x) => (x.id === cur.id ? o : x)) : [...old, o];
  db.changed++;
  if (!save()) { db[F.k] = old; db.changed--; return; }
  $("dlg").close(); render();
  navigator.storage?.persist?.().catch(() => {});
});
$("dlgDel").addEventListener("click", () => {
  if (!confirm("Usunąć ten wpis? Tego nie da się cofnąć.")) return;
  const k = FORMS[cur.kind].k; db[k] = db[k].filter((x) => x.id !== cur.id); db.changed++; save(); $("dlg").close(); render();
});
document.addEventListener("click", (e) => {
  const at = (n) => e.target.closest(`[data-${n}]`)?.dataset[n];
  let x;
  if ((x = at("add"))) openForm(x);
  else if ((x = at("go"))) go(x);
  else if ((x = at("hide"))) { db.hidden.push(x); save(); render(); }
  else if ((x = at("paid"))) { const m = db.money.find((y) => y.id === x); if (m) { m.paid = "tak"; db.changed++; save(); render(); } }
  else if ((x = at("edit"))) { const [kind, id] = x.split("|"), it = db[FORMS[kind].k].find((y) => y.id === id); if (it) openForm(kind, it); }
});

// ---------- widoki ----------
function go(t) {
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
  document.querySelectorAll(".tab").forEach((s) => { s.hidden = s.id !== "tab-" + t; });
  window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.tab); });

const li = (edit, main, sub, right, extra = "") => `<li><button class="item" data-edit="${esc(edit)}"><span><b>${esc(main)}</b><i>${esc(sub)}</i></span><em>${esc(right || "")}</em></button>${extra}</li>`;
const none = (t) => `<li class="empty">${esc(t)}</li>`;
const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
const oldFirst = (a, b) => byDate(b, a);
const freeFrom = (o) => (o.type === "oprysk" && num(o.wait) ? plus(o.date, Math.ceil(num(o.wait))) : "");
const inDays = (d) => { const n = days(today(), d); return n === 0 ? "dziś" : n === 1 ? "jutro" : `za ${n} dni`; };
const unpaid = (m) => m.type === "sprzedaz" && m.paid === "nie";

function render() {
  const T = today();
  $("plan").textContent = lic ? "Pełna wersja" : `Darmowa · ${count()}/${LIMIT.entries}`;
  $("heroSub").textContent = new Date().toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" }) + (db.fields.length ? ` · ${fmt(db.fields.reduce((s, f) => s + num(f.area), 0))} ha` : "");
  // uwagi na dziś
  const al = [];
  for (const o of db.ops) { const d = freeFrom(o); if (d > T) al.push(`<div class="alert"><b>Karencja: ${esc(fname(o.field) || o.plot)}</b><p>${esc(o.product)}, ${esc(o.crop)}. Nie zbieraj przed ${pl(d)} (${inDays(d)}).</p></div>`); }
  for (const m of db.money) if (unpaid(m) && m.due && m.due < T) al.push(`<div class="alert red"><b>Zaległa zapłata: ${esc(m.who || m.what)}</b><p>${zl(num(m.sum))}, termin minął ${pl(m.due)}.</p><button class="link" data-paid="${esc(m.id)}">Już zapłacone</button></div>`);
  if (db.changed >= 10) al.push(`<div class="alert"><b>Zrób kopię danych</b><p>${db.backupAt ? "Ostatnia: " + pl(db.backupAt) : "Nie masz jeszcze żadnej kopii"}.</p><button class="link" data-go="wiecej">Przejdź do kopii</button></div>`);
  if (!db.fields.length) al.push(`<div class="alert"><b>Zacznij od pola</b><p>Nazwa i uprawa wystarczą. Potem część danych oprysku wpisze się sama.</p><button class="link" data-add="pole">Dodaj pierwsze pole</button></div>`);
  $("alerts").innerHTML = al.join("");
  // terminy
  const ts = [];
  for (const [k, t, ds, chk] of TERMINY) {
    const d = ds.find((x) => x >= T); if (!d || days(T, d) > 300 || db.hidden.includes(k)) continue;
    ts.push([d, `<li class="term"><span><b>${esc(t)}</b><i>${pl(d)}${chk ? " · " + esc(chk) : ""}</i></span><em>${inDays(d)}</em><button class="x" data-hide="${k}" aria-label="Ukryj: ${esc(t)}">×</button></li>`]);
  }
  for (const x of db.terms) ts.push([x.date, li("termin|" + x.id, x.what, pl(x.date), x.date < T ? "minął" : inDays(x.date))]);
  $("terms").innerHTML = ts.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]).join("") || none("Brak terminów.");
  // pola
  $("fields").innerHTML = db.fields.map((f) => {
    const s = db.money.filter((m) => m.field === f.id).reduce((a, m) => a + (m.type === "koszt" ? -1 : 1) * num(m.sum), 0);
    const map = /^-?\d+(\.\d+)?, ?-?\d+(\.\d+)?$/.test(f.gps || "") ? `<a class="nav" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(f.gps)}">Pokaż na mapie</a>` : "";
    return li("pole|" + f.id, f.name, [f.crop, f.area && fmt(num(f.area)) + " ha", f.plot].filter(Boolean).join(" · "), s ? zl(s) : "", map);
  }).join("") || none("Nie masz jeszcze pól.");
  const keep = $("opFilter").value;
  $("opFilter").innerHTML = [["", "wszystko"], ["oprysk", "tylko opryski"], ...db.fields.map((f) => ["p:" + f.id, "pole: " + f.name])].map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join("");
  $("opFilter").value = keep; if ($("opFilter").selectedIndex < 0) $("opFilter").value = "";
  renderOps(); renderMoney();
}
function renderOps() {
  const f = $("opFilter").value;
  $("ops").innerHTML = db.ops.filter((o) => !f || (f === "oprysk" ? o.type === f : o.field === f.slice(2))).sort(byDate).map((o) => (o.type === "oprysk"
    ? li("oprysk|" + o.id, "💧 " + o.product, [pl(o.date), fname(o.field) || o.plot, o.crop, o.dose].filter(Boolean).join(" · "), freeFrom(o) > today() ? "karencja" : "")
    : li("praca|" + o.id, `${o.kind}: ${o.what}`, [pl(o.date), fname(o.field)].filter(Boolean).join(" · ")))).join("") || none("Brak wpisów.");
}
$("opFilter").addEventListener("change", renderOps);
const moneyOfYear = () => db.money.filter((m) => m.date.startsWith($("year").value));
function renderMoney() {
  const ys = [...new Set([today().slice(0, 4), ...db.money.map((m) => m.date.slice(0, 4))])].sort().reverse(), y0 = $("year").value;
  $("year").innerHTML = ys.map((y) => `<option>${esc(y)}</option>`).join(""); $("year").value = ys.includes(y0) ? y0 : today().slice(0, 4);
  const M = moneyOfYear(), sum = (f) => M.filter(f).reduce((s, m) => s + num(m.sum), 0);
  const s = sum((m) => m.type === "sprzedaz"), k = sum((m) => m.type === "koszt");
  $("sums").innerHTML = [["Sprzedaż", s], ["Wydatki", k], ["Wynik", s - k], ["Czekasz na", sum(unpaid)]].map(([n, v]) => `<div><i>${n}</i><b>${zl(v)}</b></div>`).join("");
  $("money").innerHTML = M.sort(byDate).map((m) => li(m.type + "|" + m.id, m.what,
    [pl(m.date), m.who, num(m.kg) ? `${fmt(num(m.kg))} kg po ${fmt(num(m.sum) / num(m.kg))} zł` : "", unpaid(m) ? "niezapłacone" : ""].filter(Boolean).join(" · "),
    (m.type === "koszt" ? "−" : "+") + zl(num(m.sum)))).join("") || none("Brak wpisów w tym roku.");
}
$("year").addEventListener("change", renderMoney);

// ---------- kalkulator ----------
function calc() {
  const c = num($("cCost").value), kg = num($("cKg").value), l = num($("cLoss").value), p = num($("cProfit").value);
  let t = "Wpisz koszt i zbiór.";
  if (c > 0 && kg > 0) {
    if (l < 0 || l >= 100) t = "Straty muszą być mniejsze niż 100%.";
    else { const min = c / (kg * (1 - l / 100)); t = `Wychodzisz na zero przy ${fmt(min)} zł/kg.` + (p > 0 ? ` Z zyskiem ${fmt(p)}% od kosztów: ${fmt(min * (1 + p / 100))} zł/kg.` : ""); }
  }
  $("cOut").textContent = t;
}
["cCost", "cKg", "cLoss", "cProfit"].forEach((i) => $(i).addEventListener("input", calc));

// ---------- wspólna oferta (tylko na ekranie, bez zapisu) ----------
function gRow() { const d = document.createElement("div"); d.className = "grow"; d.innerHTML = '<input placeholder="Gospodarstwo" aria-label="Gospodarstwo"><input class="gt" inputmode="decimal" placeholder="tony" aria-label="Ilość w tonach">'; $("gRows").append(d); }
const tons = () => [...document.querySelectorAll(".gt")].map((i) => num(i.value)).filter((n) => n > 0);
const total = (r) => fmt(r.reduce((a, b) => a + b, 0));
function gSum() { const r = tons(); $("gSum").textContent = r.length ? `Razem: ${total(r)} t (gospodarstwa: ${r.length})` : "Wpisz ilości w tonach."; }
$("gAdd").addEventListener("click", gRow); $("gRows").addEventListener("input", gSum);
function offer() {
  const r = tons(), v = (i) => $(i).value.trim();
  if (!v("gProd") || !r.length) return "";
  return [r.length > 1 ? `Dzień dobry, oferujemy wspólnie: ${v("gProd")}.` : `Dzień dobry, oferuję: ${v("gProd")}.`,
    `Ilość: ${total(r)} t${r.length > 1 ? ` (jedna oferta, liczba gospodarstw: ${r.length})` : ""}.`,
    v("gArea") && `Okolica: ${v("gArea")}.`, v("gWhen") && `Termin: ${v("gWhen")}.`, "Prosimy o cenę, warunki odbioru i termin zapłaty.", v("gTel") && `Kontakt: ${v("gTel")}`].filter(Boolean).join("\n");
}
$("gShare").addEventListener("click", async () => {
  const text = offer(); if (!text) return msg("gMsg", "Wpisz produkt i przynajmniej jedną ilość.", true);
  try {
    if (navigator.share) { await navigator.share({ text }); msg("gMsg", "Gotowe."); }
    else { await navigator.clipboard.writeText(text); msg("gMsg", "Skopiowano. Wklej do SMS-a lub maila:\n\n" + text); }
  } catch (e) { if (e.name !== "AbortError") msg("gMsg", "Skopiuj i wyślij:\n\n" + text); }
});

// ---------- pliki ----------
async function file(name, text, type) {
  const f = new File([text], name, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === "AbortError") return false; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
// Płaska tabela bez scalonych komórek. Tekst zaczynający się od = + - @ poprzedzamy apostrofem, żeby Excel nie uznał go za formułę.
const cell = (s) => { let x = String(s ?? "").replace(/\s*\r?\n\s*/g, " "); if (/^[=+\-@]/.test(x)) x = "'" + x; return /[";]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
// przy pełnej wersji każdy wiersz pliku dostaje na końcu właściciela kodu i jego numer
const owner = (rows) => (lic ? rows.map((r, i) => [...r, ...(i ? [lic.n, lic.id] : ["wlasciciel", "id_kodu"])]) : rows);
const csv = (rows) => "﻿" + owner(rows).map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
const dec = (s) => String(s ?? "").replace(".", ",");
const opsCsv = () => csv([["data", "godzina", "lokalizacja", "pole", "uprawa", "kod_EPPO", "BBCH", "srodek", "nr_zezwolenia", "dawka", "powierzchnia_ha", "przyczyna", "karencja_dni", "uwagi"],
  ...db.ops.filter((o) => o.type === "oprysk").sort(oldFirst).map((o) => [o.date, o.time, o.plot, fname(o.field), o.crop, o.eppo, o.bbch, o.product, o.permit, o.dose, dec(o.area), o.reason, dec(o.wait), o.note])]);
const moneyCsv = () => csv([["data", "rodzaj", "co", "kwota_zl", "kg", "kupujacy", "termin_zaplaty", "zaplacone", "pole", "notatka"],
  ...moneyOfYear().sort(oldFirst).map((m) => [m.date, m.type === "koszt" ? "wydatek" : "sprzedaż", m.what, dec(m.sum), dec(m.kg), m.who, m.due, m.paid, fname(m.field), m.note])]);
$("csvOps").addEventListener("click", () => {
  if (!db.ops.some((o) => o.type === "oprysk")) return msg("csvMsg", "Nie masz jeszcze oprysków.", true);
  msg("csvMsg", ""); file(`ewidencja-opryskow-${today()}.csv`, opsCsv(), "text/csv");
});
$("csvMoney").addEventListener("click", () => file(`pieniadze-${$("year").value}.csv`, moneyCsv(), "text/csv"));
$("backup").addEventListener("click", async () => {
  if (!await file(`pau-rolnik-kopia-${today()}.json`, JSON.stringify(db), "application/json")) return;
  db.backupAt = today(); db.changed = 0; save(); render(); msg("dataMsg", "Kopia przygotowana. Sprawdź, czy plik się zapisał, i trzymaj go poza tym telefonem.");
});
$("restore").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const o = JSON.parse(await f.text()); if (o?.v !== 1 || !Array.isArray(o.fields)) throw new Error("format");
    const n = clean(o);
    if (!confirm(`W kopii: pola ${n.fields.length}, wpisy ${n.ops.length + n.money.length}. Kopia zastąpi wszystko, co masz teraz w aplikacji. Wczytać?`)) return;
    const old = db; n.lic = lic ? db.lic : n.lic || db.lic; db = n;
    if (!save()) { db = old; return; }
    await checkLic(); render(); msg("dataMsg", "Wczytano kopię.");
  } catch { msg("dataMsg", "To nie jest kopia z Rolnik – PAU.", true); } finally { e.target.value = ""; }
});
$("wipe").addEventListener("click", () => {
  if (!confirm("Usunąć WSZYSTKIE pola i wpisy z tego telefonu? Bez kopii nie da się ich odzyskać.")) return;
  const l = db.lic; db = EMPTY(); db.lic = l; broken = false; save(); render(); msg("dataMsg", "Usunięto.");
});

// ---------- pełna wersja: kod podpisany kluczem prywatnym, sprawdzany bez internetu ----------
const unb = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function verify(code) {
  try {
    const [p, b, s] = code.split("."); if (p !== "R1") return null;
    const alg = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", PUB, alg, false, ["verify"]);
    if (!await crypto.subtle.verify(alg, key, unb(s), new TextEncoder().encode(p + "." + b))) return null;
    const o = JSON.parse(new TextDecoder().decode(unb(b))); return isDate(o.d) ? o : null;
  } catch { return null; }
}
// nazwisko i numer pochodzą z podpisanego kodu, więc nie da się ich zmienić w aplikacji
const licId = async (o) => /^\d{6}$/.test(o.i || "") ? o.i : String(new DataView(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(o.n + "|" + o.d))).getUint32(0) % 1e6).padStart(6, "0");
async function checkLic() {
  const o = db.lic ? await verify(db.lic) : null; const id = o ? `R-${await licId(o)}` : ""; lic = o && o.d >= today() ? { ...o, id } : null;
  $("licBuy").hidden = !!lic;
  $("who").hidden = !lic; $("who").textContent = lic ? `Gospodarstwo: ${lic.n} · ID ${lic.id}` : "";
  $("licInfo").textContent = lic ? `Pełna wersja dla: ${lic.n} (ID ${lic.id}), do ${pl(lic.d)}. Dziękujemy za wsparcie!`
    : o ? `Skończyła się ${pl(o.d)}. Wszystkie wpisy zostają, limit dotyczy tylko nowych.`
    : `Za darmo masz wszystkie funkcje, ${LIMIT.fields} pola i ${LIMIT.entries} wpisów. Poprawianie i pobieranie danych działa zawsze.`;
}
$("licBtn").addEventListener("click", async () => {
  const c = $("lic").value.replace(/\s/g, ""), o = await verify(c);
  if (!o) return msg("licMsg", "Ten kod jest nieprawidłowy. Wklej go w całości.", true);
  if (o.d < today()) return msg("licMsg", `Ten kod był ważny do ${pl(o.d)}.`, true);
  db.lic = c; if (!save()) return;
  await checkLic(); render(); msg("licMsg", `Pełna wersja włączona dla: ${lic.n}.`);
});

// ---------- start ----------
const mail = (s, b) => `mailto:${MAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
$("price").textContent = CENA;
$("joinPrice").textContent = WOLNE > 0 ? `Za darmo dla pierwszych 3 gospodarstw. Wolne miejsca: ${WOLNE}.` : `Karta jest w cenie pełnej wersji: ${CENA}.`;
$("buyMail").href = mail("Rolnik – PAU: pełna wersja", "Dzień dobry,\n\nchcę kupić pełną wersję Rolnik – PAU na rok. Proszę o potwierdzenie i dane do przelewu.\n\nImię i nazwisko:\nFaktura (tak/nie, jeśli tak: dane):\nChcę też kartę gospodarstwa w zakładce Razem (tak/nie):\nChcę dostać kod od razu po wpłacie i wiem, że po jego otrzymaniu nie mogę odstąpić od umowy bez podania przyczyny (wpisz tak/nie):\n");
$("joinMail").href = mail("Rolnik – PAU: zgłaszam gospodarstwo", "Dzień dobry,\n\nnazwa gospodarstwa:\nmiejscowość:\nco produkuję:\nstrona lub telefon do publikacji:\n" + (WOLNE > 0 ? "" : `\nWiem, że karta jest w cenie pełnej wersji (${CENA}).\n`));
$("fbMail").href = mail("Rolnik – PAU: opinia", "");
$("dl-crops").innerHTML = Object.keys(UPRAWY).map((c) => `<option value="${esc(c)}"></option>`).join("");
$("tastes").innerHTML = SMAKI.map((s) => `<li>${esc(s)}</li>`).join("");
gRow(); gRow(); gRow(); gSum();
try { load(); } catch { broken = true; alert("Nie udało się odczytać zapisanych danych. Nie kasuję ich. Napisz na " + MAIL + "."); }
render();
checkLic().then(render);
if (["pola", "kasa", "razem", "wiecej"].includes(location.hash.slice(1))) go(location.hash.slice(1));
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) $("installCard").hidden = true;
let inst = null;
// Instrukcja z obrazkami: rozwija część dla tego telefonu. Link do wysłania: #instalacja
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(navigator.userAgent);
$("inApp").hidden = !/LinkedInApp|FBA[NV]|Instagram/.test(navigator.userAgent);
const pokazInst = () => {
  if ($("installCard").hidden) return;
  go("wiecej"); $("instIphone").open = IOS; $("instAndroid").open = ANDROID;
  $("installCard").classList.add("pokaz"); $("installCard").scrollIntoView({ block: "start" });
};
if (location.hash === "#instalacja") pokazInst();
addEventListener("hashchange", () => { if (location.hash === "#instalacja") pokazInst(); });
// Pasek „Zainstaluj na telefonie” na pierwszym ekranie: tylko telefon w przeglądarce, do zamknięcia krzyżykiem lub instalacji.
const BAR = "pau-rolnik-pasek";
const barOff = () => { $("installBar").hidden = true; try { localStorage.setItem(BAR, "1"); } catch {} };
try { $("installBar").hidden = $("installCard").hidden || !!window.Capacitor || !matchMedia("(pointer: coarse)").matches || !!localStorage.getItem(BAR); } catch {}
$("barX").addEventListener("click", barOff);
$("barGo").addEventListener("click", () => {
  if (inst) { inst.prompt(); inst = null; $("installBtn").hidden = true; return; }
  pokazInst(); // przeglądarka bez własnego okna: kroki
});
addEventListener("appinstalled", () => { barOff(); $("installCard").hidden = true; });
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); inst = e; $("installBtn").hidden = false; });
$("installBtn").addEventListener("click", () => { if (!inst) return; inst.prompt(); inst = null; $("installBtn").hidden = true; });
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("dlg").open) checkLic().then(render); });
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
