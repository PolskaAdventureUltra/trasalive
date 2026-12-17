"use strict";
// Agro – PAU: wszystkie dane tylko w localStorage tego urządzenia. Brak serwera i zapytań do internetu.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KEY = "pau-agro-v1";
const EMPTY = () => ({ v: 1, rooms: [], stays: [], money: [], terms: [], house: {}, checks: [], hidden: [], lic: "", backupAt: "", changed: 0 });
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
  for (const k of ["rooms", "stays", "money", "terms"]) if (Array.isArray(o?.[k])) r[k] = o[k].filter((x) => x && typeof x === "object").map((x) => {
    const y = {}; for (const [a, b] of Object.entries(x)) if (/^[a-z]{1,12}$/i.test(a)) y[a] = str(b);
    if (!y.id) y.id = newId();
    return y;
  }).filter((x) => k === "rooms" || (isDate(x.date) && (k !== "stays" || (isDate(x.end) && x.end > x.date && x.who))));
  for (const k of ["hidden", "checks"]) if (Array.isArray(o?.[k])) r[k] = o[k].map(str);
  if (o?.house && typeof o.house === "object") for (const k of [...HOUSE.map((x) => x[0]), "tax"]) r.house[k] = str(o.house[k]);
  r.lic = str(o?.lic); r.backupAt = isDate(o?.backupAt) ? o.backupAt : ""; r.changed = Number(o?.changed) || 0;
  return r;
}
function load() { const raw = localStorage.getItem(KEY); if (raw) db = clean(JSON.parse(raw)); }
function save() {
  if (broken) { alert("Nie można odczytać wcześniejszych danych, więc niczego nie nadpisuję. Napisz na " + MAIL + "."); return false; }
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { alert("Telefon nie pozwolił zapisać danych. Sprawdź tryb prywatny i wolne miejsce."); return false; }
}

// ---------- formularze: [klucz, etykieta, typ, wymagane, podpowiedź] ----------
const roomOpts = () => db.rooms.map((r) => [r.id, r.name]);
const rname = (id) => db.rooms.find((r) => r.id === id)?.name || "pokój usunięty";
const nights = (s) => days(s.date, s.end);
const left = (s) => num(s.sum) - num(s.paid);
const isOn = (s) => s.status !== "odwołana";
function stayErr(o) {
  if (o.end <= o.date) return "Wyjazd musi być po przyjeździe.";
  if (num(o.paid) > num(o.sum)) return "Wpłata jest większa niż cena pobytu.";
  const c = isOn(o) && db.stays.find((s) => s.id !== o.id && isOn(s) && s.room === o.room && s.date < o.end && s.end > o.date);
  return c ? `Ten pokój jest zajęty: ${c.who}, ${pl(c.date)}–${pl(c.end)}.` : "";
}
const FORMS = {
  pokoj: { t: "Pokój", k: "rooms", f: [["name", "Nazwa pokoju lub domku", "text", 1, "np. Pokój z widokiem na sad"], ["beds", "Miejsca do spania", "num"], ["price", "Cena za noc (zł)", "num"], ["note", "Wyposażenie, uwagi", "long"]] },
  pobyt: { t: "Rezerwacja", k: "stays", check: stayErr, f: [["room", "Pokój", "room", 1], ["date", "Przyjazd", "date", 1], ["end", "Wyjazd", "date", 1], ["who", "Gość (imię lub nazwisko)", "text", 1], ["tel", "Telefon", "text"], ["people", "Liczba osób", "num"], ["sum", "Cena za cały pobyt (zł)", "num", 1], ["paid", "Wpłacono do tej pory (zł)", "num"], ["status", "Stan", ["potwierdzona", "wstępna", "odwołana"]], ["src", "Skąd gość", ["telefon", "polecenie", "własna strona", "portal rezerwacyjny", "stały gość", "inne"]], ["note", "Życzenia", "long", 0, "np. dieta, łóżeczko, pies"]] },
  koszt: { t: "Wydatek", k: "money", f: [["date", "Data", "date", 1], ["what", "Za co", "text", 1, "np. pranie, prąd, opał"], ["sum", "Kwota (zł)", "num", 1], ["note", "Notatka (nr faktury)", "text"]] },
  wplyw: { t: "Inny wpływ", k: "money", f: [["date", "Data", "date", 1], ["what", "Za co", "text", 1, "np. ognisko, sery"], ["sum", "Kwota (zł)", "num", 1], ["note", "Notatka", "text"]] },
  termin: { t: "Własny termin", k: "terms", f: [["date", "Data", "date", 1], ["what", "Co", "text", 1, "np. przegląd kominiarski"]] },
};
let cur = null;
const count = () => db.stays.length + db.money.length;
function blocked(kind) {
  if (lic || kind === "termin") return false;
  return kind === "pokoj" ? db.rooms.length >= LIMIT.rooms : count() >= LIMIT.entries;
}
function openForm(kind, item, preset) {
  if (kind === "pobyt" && !db.rooms.length) kind = "pokoj"; // najpierw pokój
  if (!item && blocked(kind)) {
    go("wiecej"); msg("licMsg", "Darmowa wersja jest pełna. Twoje wpisy zostają: możesz je czytać, poprawiać i pobierać.", true); return;
  }
  const F = FORMS[kind], v = item || { date: today(), end: plus(today(), 1), ...preset };
  cur = { kind, id: item?.id };
  $("dlgT").textContent = (item ? "Popraw: " : "Dodaj: ") + F.t.toLowerCase();
  $("dlgF").innerHTML = F.f.map(([k, label, type, req, ph]) => {
    const id = "f-" + k, a = `id="${id}" name="${k}" ${ph ? `placeholder="${esc(ph)}"` : ""}`;
    const opts = type === "room" ? roomOpts() : Array.isArray(type) ? type.map((x) => [x, x]) : null;
    let h;
    if (opts) h = `<select ${a}>${opts.map(([x, n]) => `<option value="${esc(x)}" ${x === (v[k] ?? "") ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
    else if (type === "long") h = `<textarea ${a} rows="2">${esc(v[k])}</textarea>`;
    else {
      const val = type === "num" ? String(v[k] ?? "").replace(".", ",") : v[k];
      h = `<input ${a} value="${esc(val)}" ${type === "date" || type === "time" ? `type="${type}"` : type === "num" ? 'inputmode="decimal"' : ""}>`;
    }
    return `<label for="${id}">${esc(label)}${req ? " *" : ""}</label>${h}`;
  }).join("");
  $("dlgDel").hidden = !item; msg("dlgMsg", ""); $("dlg").showModal(); $("dlg").scrollTop = 0;
}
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
  if (F.k === "money") o.type = cur.kind;
  const err = F.check?.(o); if (err) return msg("dlgMsg", err, true);
  const old = db[F.k];
  db[F.k] = cur.id ? old.map((x) => (x.id === cur.id ? o : x)) : [...old, o];
  db.changed++;
  if (!save()) { db[F.k] = old; db.changed--; return; }
  $("dlg").close(); render();
  navigator.storage?.persist?.().catch(() => {});
});
$("dlgDel").addEventListener("click", () => {
  if (cur.kind === "pokoj" && db.stays.some((s) => s.room === cur.id && s.end > today())) return msg("dlgMsg", "Ten pokój ma jeszcze rezerwacje. Najpierw je usuń lub przenieś.", true);
  if (!confirm("Usunąć ten wpis? Tego nie da się cofnąć.")) return;
  const k = FORMS[cur.kind].k; db[k] = db[k].filter((x) => x.id !== cur.id); db.changed++; save(); $("dlg").close(); render();
});
document.addEventListener("click", (e) => {
  const at = (n) => e.target.closest(`[data-${n}]`)?.dataset[n];
  let x;
  if ((x = at("add"))) openForm(x);
  else if ((x = at("go"))) go(x);
  else if ((x = at("hide"))) { db.hidden.push(x); save(); render(); }
  else if ((x = at("paid"))) { const m = db.stays.find((y) => y.id === x); if (m) { m.paid = m.sum; db.changed++; save(); render(); } }
  else if ((x = at("edit"))) { const [kind, id] = x.split("|"), it = db[FORMS[kind].k].find((y) => y.id === id); if (it) openForm(kind, it); }
});

// ---------- widoki ----------
function go(t) {
  const reg = t === "regulamin"; if (reg) t = "goscie";
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
  document.querySelectorAll(".tab").forEach((s) => { s.hidden = s.id !== "tab-" + t; });
  if (t === "pokoje") renderCal(); // przewinięcie do dziś działa tylko na widocznej zakładce
  if (reg) scrollTo(0, $("regulamin").getBoundingClientRect().top + scrollY - 70); else scrollTo(0, 0);
}
$("tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(b.dataset.tab); });

const li = (edit, main, sub, right) => `<li><button class="item" data-edit="${esc(edit)}"><span><b>${esc(main)}</b><i>${esc(sub)}</i></span><em>${esc(right || "")}</em></button></li>`;
const none = (t) => `<li class="empty">${esc(t)}</li>`;
const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
const oldFirst = (a, b) => byDate(b, a);
const inDays = (d) => { const n = days(today(), d); return n === 0 ? "dziś" : n === 1 ? "jutro" : `za ${n} dni`; };
const stayLi = (s, right) => li("pobyt|" + s.id, s.who, [rname(s.room), `${pl(s.date)}–${pl(s.end)}`, `noce: ${nights(s)}`, num(s.people) ? `osoby: ${num(s.people)}` : "", s.status !== "potwierdzona" ? s.status : ""].filter(Boolean).join(" · "), right);
let month = today().slice(0, 7);
const monthDays = () => { const [y, m] = month.split("-").map(Number); return new Date(y, m, 0).getDate(); };

function render() {
  const T = today(), on = db.stays.filter(isOn), h = db.house;
  $("plan").textContent = lic ? "Pełna wersja" : `Darmowa · ${count()}/${LIMIT.entries}`;
  $("heroT").textContent = h.name || "Goście, pokoje i spokój w jednym miejscu";
  const now = on.filter((s) => s.date <= T && s.end > T);
  $("heroSub").textContent = new Date().toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" }) + (db.rooms.length ? ` · zajęte pokoje: ${new Set(now.map((s) => s.room)).size} z ${db.rooms.length}` : "");
  // uwagi na dziś
  const al = [], warn = (b, p, extra = "", red) => al.push(`<div class="alert${red ? " red" : ""}"><b>${esc(b)}</b><p>${esc(p)}</p>${extra}</div>`);
  if (USTAWA_OD) { const [y, m, d] = USTAWA_OD.split("-").map(Number), k = iso(new Date(y, m + 3, d)); if (k >= T) warn("Regulamin do gminy", `Termin: ${pl(k)} (${inDays(k)}).`, '<button class="link" data-go="regulamin">Przygotuj regulamin</button>'); }
  for (const s of on) if (left(s) > 0 && s.end <= T) warn(`Do zapłaty: ${s.who}`, `${zl(left(s))}, pobyt skończył się ${pl(s.end)}.`, `<button class="link" data-paid="${esc(s.id)}">Już zapłacone</button>`, true);
  for (const s of on) if (s.status === "wstępna" && s.date > T && days(T, s.date) <= 14) warn(`Niepotwierdzona rezerwacja: ${s.who}`, `Przyjazd ${inDays(s.date)}, ${rname(s.room)}.`);
  if (db.changed >= 10) warn("Zrób kopię danych", db.backupAt ? "Ostatnia: " + pl(db.backupAt) + "." : "Nie masz jeszcze żadnej kopii.", '<button class="link" data-go="wiecej">Przejdź do kopii</button>');
  if (!db.rooms.length) warn("Zacznij od pokoju", "Wystarczy nazwa. Cena za noc sama podpowie koszt pobytu.", '<button class="link" data-add="pokoj">Dodaj pierwszy pokój</button>');
  $("alerts").innerHTML = al.join("");
  // ruch: kto wyjeżdża, przyjeżdża, jest
  const mv = [...on.filter((s) => s.end === T).map((s) => stayLi(s, "wyjeżdża")), ...on.filter((s) => s.date === T).map((s) => stayLi(s, "przyjeżdża")), ...now.filter((s) => s.date < T).map((s) => stayLi(s, "w domu")),
    ...on.filter((s) => s.date > T && days(T, s.date) <= 14).sort(oldFirst).map((s) => stayLi(s, inDays(s.date)))];
  $("moves").innerHTML = mv.join("") || none("Nikogo w ciągu najbliższych 14 dni.");
  // terminy
  const ts = [];
  for (const [k, t, ds, chk] of TERMINY) {
    const d = ds.find((x) => x >= T); if (!d || days(T, d) > 300 || db.hidden.includes(k)) continue;
    ts.push([d, `<li class="term"><span><b>${esc(t)}</b><i>${pl(d)}${chk ? " · " + esc(chk) : ""}</i></span><em>${inDays(d)}</em><button class="x" data-hide="${k}" aria-label="Ukryj: ${esc(t)}">×</button></li>`]);
  }
  for (const x of db.terms) ts.push([x.date, li("termin|" + x.id, x.what, pl(x.date), x.date < T ? "minął" : inDays(x.date))]);
  $("terms").innerHTML = ts.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]).join("") || none("Brak terminów.");
  $("rooms").innerHTML = db.rooms.map((r) => li("pokoj|" + r.id, r.name, [num(r.beds) ? `miejsca: ${fmt(num(r.beds))}` : "", r.note].filter(Boolean).join(" · "), num(r.price) ? `${fmt(num(r.price))} zł / noc` : "")).join("") || none("Nie masz jeszcze pokoi.");
  renderCal(); renderStays(); renderMoney(); renderMsg(); renderChecks(); renderReg();
}
function renderCal() {
  const n = monthDays(), T = today(), dd = [...Array(n)].map((_, i) => `${month}-${pad(i + 1)}`);
  $("mName").textContent = new Date(month + "-15T12:00").toLocaleDateString("pl-PL", { month: "long", year: "numeric" });
  let used = 0;
  const rows = db.rooms.map((r) => `<tr><th scope="row">${esc(r.name)}</th>${dd.map((d) => {
    const s = db.stays.find((x) => isOn(x) && x.room === r.id && x.date <= d && x.end > d);
    if (s) used++;
    return s ? `<td><button class="busy ${s.status === "wstępna" ? "maybe" : ""} ${s.date === d ? "first" : ""}" data-edit="pobyt|${esc(s.id)}" aria-label="${pl(d)}: ${esc(s.who)}">${s.date === d ? esc([...s.who][0].toUpperCase()) : ""}</button></td>`
      : `<td><button data-day="${esc(r.id)}|${d}" aria-label="${pl(d)}: wolne"></button></td>`;
  }).join("")}</tr>`).join("");
  $("cal").innerHTML = db.rooms.length ? `<table><thead><tr><th></th>${dd.map((d) => `<th class="${d === T ? "now" : ""} ${[0, 6].includes(new Date(d + "T12:00").getDay()) ? "we" : ""}">${+d.slice(8)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>` : '<p class="hint">Dodaj pokój, a zobaczysz tu kalendarz.</p>';
  $("mStat").textContent = db.rooms.length ? `Zajęte noce: ${used} z ${n * db.rooms.length} (${fmt((100 * used) / (n * db.rooms.length), 0)}%). Dotknij wolnego dnia, żeby dodać rezerwację.` : "";
  if (month === T.slice(0, 7)) { const c = $("cal").querySelector(".now"); if (c) $("cal").scrollLeft = Math.max(0, c.offsetLeft - 130); }
  renderTax();
}
function moveMonth(k) { const [y, m] = month.split("-").map(Number); month = iso(new Date(y, m - 1 + k, 1)).slice(0, 7); renderCal(); }
$("mPrev").addEventListener("click", () => moveMonth(-1)); $("mNext").addEventListener("click", () => moveMonth(1));
$("cal").addEventListener("click", (e) => { const x = e.target.dataset.day; if (x) { const [room, date] = x.split("|"); openForm("pobyt", null, { room, date, end: plus(date, 1) }); suggest(); } });
function suggest() { // cena = noce × cena pokoju, dopóki gospodarz nie wpisze własnej
  const r = db.rooms.find((x) => x.id === $("f-room").value), n = isDate($("f-date").value) && isDate($("f-end").value) ? days($("f-date").value, $("f-end").value) : 0;
  if (r && num(r.price) && n > 0 && !$("f-sum").dataset.own) $("f-sum").value = String(num(r.price) * n).replace(".", ",");
}
$("dlgF").addEventListener("change", (e) => { if (cur.kind !== "pobyt") return; if (e.target.name === "sum") e.target.dataset.own = "1"; if (e.target.name === "date" && isDate(e.target.value) && $("f-end").value <= e.target.value) $("f-end").value = plus(e.target.value, 1); if (["room", "date", "end"].includes(e.target.name)) suggest(); });
function renderStays() {
  const f = $("sFilter").value, T = today();
  const L = db.stays.filter((s) => !f || s.end >= T).sort(f ? oldFirst : byDate);
  $("stays").innerHTML = L.map((s) => stayLi(s, isOn(s) && left(s) > 0 ? `zostało ${zl(left(s))}` : "")).join("") || none("Brak rezerwacji.");
}
$("sFilter").addEventListener("change", renderStays);
const moneyOfYear = () => { const y = $("year").value; return [...db.stays.filter((s) => isOn(s) && s.date.startsWith(y)).map((s) => ({ id: s.id, type: "pobyt", date: s.date, what: "Pobyt: " + s.who, sum: s.sum, paid: s.paid, note: rname(s.room) })), ...db.money.filter((m) => m.date.startsWith(y))]; };
function renderMoney() {
  const ys = [...new Set([today().slice(0, 4), ...db.money.map((m) => m.date.slice(0, 4)), ...db.stays.map((s) => s.date.slice(0, 4))])].sort().reverse(), y0 = $("year").value;
  $("year").innerHTML = ys.map((y) => `<option>${esc(y)}</option>`).join(""); $("year").value = ys.includes(y0) ? y0 : today().slice(0, 4);
  const M = moneyOfYear(), sum = (t) => M.filter((m) => m.type === t).reduce((s, m) => s + num(m.sum), 0), w = M.filter((m) => m.type === "pobyt").reduce((s, m) => s + left(m), 0);
  $("sums").innerHTML = [["Pobyty i inne wpływy", sum("pobyt") + sum("wplyw")], ["Wydatki", sum("koszt")], ["Wynik", sum("pobyt") + sum("wplyw") - sum("koszt")], ["Czekasz na", w]].map(([n, v]) => `<div><i>${n}</i><b>${zl(v)}</b></div>`).join("");
  $("money").innerHTML = M.sort(byDate).map((m) => li(m.type + "|" + m.id, m.what, [pl(m.date), m.note].filter(Boolean).join(" · "), (m.type === "koszt" ? "−" : "+") + zl(num(m.sum)))).join("") || none("Brak wpisów w tym roku.");
}
$("year").addEventListener("change", renderMoney);

// ---------- kalkulatory ----------
function calc() {
  const f = num($("cFix").value), r = num($("cRooms").value), n = num($("cNights").value), v = num($("cVar").value);
  $("cOut").textContent = n > 365 ? "Rok ma 365 nocy." : f > 0 && r > 0 && n > 0 ? `Jedna noc kosztuje Cię ${zl(f / (r * n) + v)}. Poniżej tej ceny dokładasz do gościa.` : "Wpisz koszty, pokoje i noce.";
}
["cFix", "cRooms", "cNights", "cVar"].forEach((i) => $(i).addEventListener("input", calc));
function taxNights() { // osobodoby w wybranym miesiącu, tylko pobyty dłuższe niż jedna noc
  const a = month + "-01", b = plus(`${month}-${pad(monthDays())}`, 1);
  return db.stays.filter((s) => isOn(s) && nights(s) > 1).reduce((t, s) => t + Math.max(0, days(s.date > a ? s.date : a, s.end < b ? s.end : b)) * (num(s.people) || 1), 0);
}
function renderTax() { const n = taxNights(), r = num(db.house.tax); $("taxOut").textContent = `${$("mName").textContent}: osoby × doby = ${n}` + (r ? `, razem ${zl(n * r)}` : ""); }
$("taxRate").addEventListener("change", () => { const v = $("taxRate").value.trim(); if (v && !/^\d+([.,]\d+)?$/.test(v)) { $("taxRate").value = ""; return; } db.house.tax = v ? String(num(v)) : ""; save(); renderTax(); });

// ---------- wiadomości do gości ----------
async function share(text, id) {
  try {
    if (navigator.share) { await navigator.share({ text }); msg(id, "Gotowe."); }
    else { await navigator.clipboard.writeText(text); msg(id, "Skopiowano. Wklej do SMS-a lub maila."); }
  } catch (e) { if (e.name !== "AbortError") msg(id, "Nie udało się udostępnić. Zaznacz i skopiuj tekst ręcznie.", true); }
}
function message() {
  const s = db.stays.find((x) => x.id === $("mStay").value), h = db.house; if (!s) return "";
  const sign = "\n\nPozdrawiamy\n" + [h.name, h.tel].filter(Boolean).join(", "), when = `${pl(s.date)}–${pl(s.end)}`;
  return {
    ok: `Dzień dobry, potwierdzamy rezerwację: ${rname(s.room)}, ${when}.\nCena pobytu: ${zl(num(s.sum))}${num(s.paid) ? `, wpłacono ${zl(num(s.paid))}, zostało ${zl(left(s))}` : ""}.\nPrzyjazd od ${h.inn || "15:00"}, wyjazd do ${h.out || "11:00"}.`,
    zadatek: `Dzień dobry, dziękujemy za rezerwację: ${rname(s.room)}, ${when}. Prosimy o zadatek w wysokości ${zl(Math.round(num(s.sum) * 0.3))}. Po wpłacie potwierdzimy termin.\nNumer konta: `,
    przed: `Dzień dobry, czekamy na Państwa ${pl(s.date)} od ${h.inn || "15:00"}.${h.addr ? `\nAdres: ${h.addr}` : ""}${left(s) > 0 ? `\nDo zapłaty na miejscu: ${zl(left(s))}.` : ""}\nProsimy o krótką wiadomość, o której mniej więcej Państwo będą.`,
    po: `Dzień dobry, dziękujemy za wspólny czas. Mamy nadzieję, że udało się odpocząć. Jeśli było dobrze, prosimy o krótką opinię lub polecenie nas znajomym. Do zobaczenia!`,
  }[$("mKind").value] + sign;
}
function setMsg() { $("mText").value = message(); sms(); }
function sms() { const s = db.stays.find((x) => x.id === $("mStay").value), t = (s?.tel || "").replace(/[^\d+]/g, ""); $("mSms").hidden = !t; $("mSms").href = `sms:${t}?body=${encodeURIComponent($("mText").value)}`; }
function renderMsg() {
  const k = $("mStay").value, L = db.stays.filter((s) => isOn(s) && days(s.end, today()) <= 14).sort(oldFirst);
  $("mStay").innerHTML = L.map((s) => `<option value="${esc(s.id)}">${esc(`${s.who}, ${pl(s.date)}`)}</option>`).join("") || '<option value="">najpierw dodaj rezerwację</option>';
  if (L.some((s) => s.id === k)) $("mStay").value = k;
  setMsg();
}
["mStay", "mKind"].forEach((i) => $(i).addEventListener("change", setMsg)); $("mText").addEventListener("input", sms);
$("mShare").addEventListener("click", () => ($("mText").value.trim() ? share($("mText").value, "mMsg") : msg("mMsg", "Najpierw dodaj rezerwację.", true)));

function renderChecks() { $("checks").innerHTML = CHECKS.map((c, i) => `<li><label><input type="checkbox" data-chk="${i}" ${db.checks.includes(String(i)) ? "checked" : ""}>${esc(c)}</label></li>`).join(""); }
$("checks").addEventListener("change", (e) => { const i = e.target.dataset.chk; db.checks = db.checks.filter((x) => x !== i); if (e.target.checked) db.checks.push(i); save(); });
$("chkClear").addEventListener("click", () => { db.checks = []; save(); renderChecks(); });

// ---------- regulamin (art. 44 ust. 3 ustawy o usługach hotelarskich w nowym brzmieniu) ----------
$("houseF").innerHTML = HOUSE.map(([k, l, ph, t]) => `<label for="h-${k}">${esc(l)}</label>${t === "long" ? `<textarea id="h-${k}" rows="3" placeholder="${esc(ph)}"></textarea>` : `<input id="h-${k}" ${t ? `type="${t}"` : ""} placeholder="${esc(ph)}">`}`).join("");
function renderReg() { HOUSE.forEach(([k]) => { if (document.activeElement !== $("h-" + k)) $("h-" + k).value = db.house[k] || ""; }); $("taxRate").value = (db.house.tax || "").replace(".", ","); $("regText").value = regulamin(); }
function regulamin() {
  const h = db.house, v = (k, d) => h[k] || d || "……………………";
  const P = [
    ["Doba i przyjazd", [`Doba trwa od ${v("inn")} do ${v("out")} następnego dnia.`, "Wcześniejszy przyjazd lub późniejszy wyjazd prosimy uzgodnić z gospodarzem."]],
    ["Cisza nocna", [`Cisza nocna trwa od ${v("q1")} do ${v("q2")}.`]],
    ["Numer obiektu", [`Numer ID w Centralnym Wykazie Turystycznych Obiektów Noclegowych: ${v("nr")}.`]],
    ["Osoba odpowiedzialna za kontakt", [`W sprawach bezpieczeństwa, zwłaszcza dzieci, i porządku: ${v("person")}, tel. ${v("tel")}.`, "W nagłym zagrożeniu dzwoń pod 112."]],
    ["Bezpieczeństwo dzieci", ["Dzieci przebywają na terenie obiektu pod opieką dorosłych, szczególnie przy wodzie, ogniu, zwierzętach i maszynach.", "Przy zakwaterowaniu z dzieckiem gospodarz może poprosić o ustalenie tożsamości dziecka i jego relacji z osobą dorosłą.", "Gdy bezpieczeństwo dziecka jest zagrożone, gospodarz zawiadamia Policję."]],
    ["Zasady korzystania z obiektu", ["Prosimy dbać o wyposażenie i zgłaszać szkody gospodarzowi.", "W budynkach nie wolno palić ani używać otwartego ognia. Ognisko i grill tylko w wyznaczonym miejscu.", "Do pomieszczeń gospodarczych, maszyn i zwierząt wchodzimy tylko za zgodą gospodarza.", "Drogi ewakuacyjne muszą być wolne.", ...(h.rules || "").split("\n").map((x) => x.trim()).filter(Boolean)]],
  ];
  if (num(h.tax)) P.push(["Opłata miejscowa", [`Gmina pobiera opłatę miejscową: ${zl(num(h.tax))} za osobę za każdą rozpoczętą dobę. Zbiera ją gospodarz i przekazuje gminie.`]]);
  return [`REGULAMIN OBIEKTU\n${v("name")}${h.addr ? "\n" + h.addr : ""}`, "Regulamin obowiązuje wszystkie osoby przebywające na terenie obiektu.", ...P.map(([t, a], i) => `${i + 1}. ${t}\n` + a.map((x) => "– " + x).join("\n"))].join("\n\n");
}
$("houseSave").addEventListener("click", () => {
  const bad = HOUSE.some(([k]) => ["inn", "out", "q1", "q2"].includes(k) && $("h-" + k).value && !/^\d\d:\d\d$/.test($("h-" + k).value));
  if (bad) return msg("regMsg", "Sprawdź godziny.", true);
  HOUSE.forEach(([k]) => { db.house[k] = $("h-" + k).value.trim().slice(0, 2000); }); db.changed++;
  if (save()) { document.activeElement?.blur(); render(); msg("regMsg", "Zapisano. Regulamin jest zaktualizowany."); }
});
const regReady = () => { const miss = HOUSE.filter(([k, , , , req]) => req && !db.house[k]).map((x) => x[1]); if (miss.length) msg("regMsg", "Uzupełnij i zapisz: " + miss.join(", ") + ".", true); return !miss.length; };
$("regPrint").addEventListener("click", () => { if (regReady()) { $("print").textContent = regulamin(); window.print(); } });
$("regShare").addEventListener("click", () => { if (regReady()) share(regulamin(), "regMsg"); });

// ---------- pakiet z sąsiadami (tylko na ekranie, bez zapisu) ----------
$("packs").innerHTML = PACKS.map((p) => `<li><label><input type="checkbox" value="${esc(p)}">${esc(p)}</label></li>`).join("");
$("pShare").addEventListener("click", () => {
  const L = [...document.querySelectorAll("#packs input:checked")].map((x) => x.value), own = $("pOwn").value.trim(), h = db.house; if (own) L.push(own);
  if (!L.length) return msg("pMsg", "Zaznacz przynajmniej jedną rzecz.", true);
  share(`Zapraszamy na wieś: nocleg i to, co najlepsze w okolicy.\n${L.map((x) => "– " + x).join("\n")}${$("pPrice").value.trim() ? "\nCena: " + $("pPrice").value.trim() : ""}${h.nr ? "\nNumer ID obiektu: " + h.nr : ""}\n${[h.name, h.addr, h.tel].filter(Boolean).join(", ")}`.trim(), "pMsg");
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
const staysCsv = () => csv([["przyjazd", "wyjazd", "noce", "pokoj", "gosc", "telefon", "osoby", "cena_zl", "wplacono_zl", "stan", "skad", "zyczenia"], ...[...db.stays].sort(oldFirst).map((s) => [s.date, s.end, nights(s), rname(s.room), s.who, s.tel, s.people, dec(s.sum), dec(s.paid), s.status, s.src, s.note])]);
const moneyCsv = () => csv([["data", "rodzaj", "co", "kwota_zl", "notatka"], ...moneyOfYear().sort(oldFirst).map((m) => [m.date, { koszt: "wydatek", wplyw: "inny wpływ", pobyt: "pobyt" }[m.type], m.what, dec(m.sum), m.note])]);
$("csvStays").addEventListener("click", () => file(`rezerwacje-${today()}.csv`, staysCsv(), "text/csv"));
$("csvMoney").addEventListener("click", () => file(`pieniadze-${$("year").value}.csv`, moneyCsv(), "text/csv"));
$("anon").addEventListener("click", () => {
  const lim = plus(today(), -365), L = db.stays.filter((s) => s.end < lim && (s.who !== "gość" || s.tel || s.note));
  if (!L.length) return msg("dataMsg", "Nie ma takich danych.");
  if (!confirm(`Usunąć nazwiska, telefony i życzenia z ${L.length} starych pobytów? Daty i kwoty zostaną.`)) return;
  L.forEach((s) => { s.who = "gość"; s.tel = ""; s.note = ""; }); db.changed++; save(); render(); msg("dataMsg", "Usunięto dane gości. Pamiętaj też o starych kopiach.");
});
$("backup").addEventListener("click", async () => {
  if (!await file(`pau-agro-kopia-${today()}.json`, JSON.stringify(db), "application/json")) return;
  db.backupAt = today(); db.changed = 0; save(); render(); msg("dataMsg", "Kopia przygotowana. Sprawdź, czy plik się zapisał, i trzymaj go poza tym telefonem.");
});
$("restore").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const o = JSON.parse(await f.text()); if (o?.v !== 1 || !Array.isArray(o.rooms)) throw new Error("format");
    const n = clean(o);
    if (!confirm(`W kopii: pokoje ${n.rooms.length}, rezerwacje i wpisy ${n.stays.length + n.money.length}. Kopia zastąpi wszystko, co masz teraz w aplikacji. Wczytać?`)) return;
    const old = db; n.lic = lic ? db.lic : n.lic || db.lic; db = n;
    if (!save()) { db = old; return; }
    await checkLic(); render(); msg("dataMsg", "Wczytano kopię.");
  } catch { msg("dataMsg", "To nie jest kopia z Agro – PAU.", true); } finally { e.target.value = ""; }
});
$("wipe").addEventListener("click", () => {
  if (!confirm("Usunąć WSZYSTKIE pokoje, rezerwacje i wpisy z tego telefonu? Bez kopii nie da się ich odzyskać.")) return;
  const l = db.lic; db = EMPTY(); db.lic = l; broken = false; save(); render(); msg("dataMsg", "Usunięto.");
});

// ---------- pełna wersja: kod podpisany kluczem prywatnym, sprawdzany bez internetu ----------
const unb = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function verify(code) {
  try {
    const [p, b, s] = code.split("."); if (p !== "A1") return null;
    const alg = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", PUB, alg, false, ["verify"]);
    if (!await crypto.subtle.verify(alg, key, unb(s), new TextEncoder().encode(p + "." + b))) return null;
    const o = JSON.parse(new TextDecoder().decode(unb(b))); return isDate(o.d) ? o : null;
  } catch { return null; }
}
// nazwisko i numer pochodzą z podpisanego kodu, więc nie da się ich zmienić w aplikacji
const licId = async (o) => /^\d{6}$/.test(o.i || "") ? o.i : String(new DataView(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(o.n + "|" + o.d))).getUint32(0) % 1e6).padStart(6, "0");
async function checkLic() {
  const o = db.lic ? await verify(db.lic) : null; const id = o ? `A-${await licId(o)}` : ""; lic = o && o.d >= today() ? { ...o, id } : null;
  $("licBuy").hidden = !!lic;
  $("who").hidden = !lic; $("who").textContent = lic ? `Gospodarz: ${lic.n} · ID ${lic.id}` : "";
  $("licInfo").textContent = lic ? `Pełna wersja dla: ${lic.n} (ID ${lic.id}), do ${pl(lic.d)}. Dziękujemy za wsparcie!`
    : o ? `Skończyła się ${pl(o.d)}. Wszystkie wpisy zostają, limit dotyczy tylko nowych.`
    : `Za darmo masz wszystkie funkcje, ${LIMIT.rooms} pokoje i ${LIMIT.entries} wpisów. Poprawianie i pobieranie danych działa zawsze.`;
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
$("buyMail").href = mail("Agro – PAU: pełna wersja", "Dzień dobry,\n\nchcę kupić pełną wersję Agro – PAU na rok. Proszę o potwierdzenie i dane do przelewu.\n\nImię i nazwisko:\nFaktura (tak/nie, jeśli tak: dane):\nChcę dostać kod od razu po wpłacie i wiem, że po jego otrzymaniu nie mogę odstąpić od umowy bez podania przyczyny (wpisz tak/nie):\n");
$("joinMail").href = mail("Agro – PAU: zgłaszam miejsce", "Dzień dobry,\n\nnazwa miejsca:\nmiejscowość:\npokoje i miejsca:\nczy przyjmuję na jedną noc:\nstrona lub telefon do publikacji:\n");
$("fbMail").href = mail("Agro – PAU: opinia", "");
try { load(); } catch { broken = true; alert("Nie udało się odczytać zapisanych danych. Nie kasuję ich. Napisz na " + MAIL + "."); }
render();
checkLic().then(render);
if (["pokoje", "kasa", "goscie", "regulamin", "razem", "wiecej"].includes(location.hash.slice(1))) go(location.hash.slice(1));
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
const BAR = "pau-agro-pasek";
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
