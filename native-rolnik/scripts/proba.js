"use strict";
// TYLKO do prób na GitHubie (dokładane do wersji próbnej, nie ma go w aplikacji). Wynik pokazuje na ekranie i na zrzutach.
addEventListener("load", async () => {
  const czekaj = (ms) => new Promise((r) => setTimeout(r, ms)), wynik = [], P = (n) => window.Capacitor.registerPlugin(n);
  const spr = async (nazwa, f) => { let ok = false, info = ""; try { ok = await f(); } catch (e) { info = " " + (e?.message || e); } wynik.push(`${ok ? "OK" : "BŁĄD"} ${nazwa}${info}`); };
  const okno = () => { const p = document.createElement("pre"); p.id = "proba"; p.style.cssText = "position:fixed;z-index:99;left:8px;right:8px;top:35%;background:#fff;color:#000;border:3px solid red;padding:10px;font:14px/1.5 monospace;white-space:pre-wrap"; p.textContent = wynik.join("\n"); document.body.append(p); return p; };
  for (let i = 0; i < 60 && !document.getElementById("wersja")?.textContent; i++) await czekaj(250);
  await spr("start aplikacji i wersja", () => document.getElementById("wersja").textContent === "0.1.0");
  await spr("pola i zapis", () => { db.fields.push({ id: "p1", name: "Za stodołą", crop: "Pszenica", area: "2" }); db.ops.push({ id: "o1", type: "oprysk", date: today(), field: "p1", plot: "12/3", product: "Próba ąęł" }); return save(); });
  await czekaj(800);
  await spr("druga kopia danych", async () => (await P("Preferences").get({ key: KEY })).value === localStorage.getItem(KEY));
  await spr("plik CSV", async () => { const t = opsCsv(); await P("Filesystem").writeFile({ path: "proba.csv", data: t, directory: "CACHE", encoding: "utf8" }); const r = await P("Filesystem").readFile({ path: "proba.csv", directory: "CACHE", encoding: "utf8" }); return r.data.includes("Próba ąęł"); });
  await spr("sprawdzanie kodu", async () => (await verify("R1.eyJuIjoieCJ9.AAAA")) === null && !!crypto.subtle);
  await spr("położenie GPS", () => new Promise((ok, zle) => navigator.geolocation.getCurrentPosition((p) => ok(Math.abs(p.coords.latitude - 51.25) < 0.1), zle, { enableHighAccuracy: true, timeout: 15000 })));
  await spr("bez paska instalacji", () => document.getElementById("installBar").hidden);
  go("wiecej"); await spr("bez ceny i zakupu", () => !/49 zł/.test(document.getElementById("pelna").innerText) && document.getElementById("buyMail").hidden);
  console.log("PROBA_WYNIK " + (wynik.some((w) => w.startsWith("BŁĄD")) ? "ZLE" : "DOBRZE") + " " + wynik.join(" | "));
  render(); go("pola"); const p = okno(); await czekaj(25000); p.remove(); go("dzis"); await czekaj(12000); go("wiecej"); await czekaj(12000);
  window.alert = () => {}; window.file("proba-udostepniania.csv", opsCsv());
});
