"use strict";
// Rolnik – PAU: warstwa Android/iOS. Ładuje się przed app.js i podmienia tylko to, co w telefonie działa inaczej niż w przeglądarce.
window.ROLNIK_DZIALA = true; // dla stary.js: telefon rozumie ten kod
(async () => {
  const C = window.Capacitor, P = (n) => C.registerPlugin(n);
  const Pref = P("Preferences"), Pliki = P("Filesystem"), Share = P("Share"), Geo = P("Geolocation"), App = P("App");
  const KLUCZ = "pau-rolnik-v1", android = C.getPlatform() === "android";
  const anulowane = (e) => /cancel/i.test(e?.message || "");

  document.documentElement.classList.add(C.getPlatform());

  // System może wyczyścić localStorage (zwłaszcza iOS), dlatego trzymamy drugą kopię w pamięci aplikacji.
  try {
    const { value } = await Promise.race([Pref.get({ key: KLUCZ }), new Promise((_, zle) => setTimeout(() => zle(new Error("brak odpowiedzi")), 4000))]);
    if (value && localStorage.getItem(KLUCZ) === null) localStorage.setItem(KLUCZ, value);
    const zapisz = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { zapisz.call(this, k, v); if (k === KLUCZ) Pref.set({ key: k, value: String(v) }).catch(() => {}); };
    if (!value && localStorage.getItem(KLUCZ)) Pref.set({ key: KLUCZ, value: localStorage.getItem(KLUCZ) }).catch(() => {});
  } catch { /* bez drugiej kopii; nie nadpisujemy jej pustymi danymi */ }

  Object.defineProperty(navigator, "share", { configurable: true, value: async ({ title, text, url }) => {
    try { await Share.share({ title, text, url }); } catch (e) { if (anulowane(e)) throw new DOMException("", "AbortError"); throw e; }
  } });
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
    getCurrentPosition: (ok, zle, opcje) => { Geo.getCurrentPosition(opcje).then(ok, zle); },
  } });

  await new Promise((ok, zle) => { const s = document.createElement("script"); s.src = "app.js"; s.onload = ok; s.onerror = zle; document.body.append(s); });
  if (typeof window.go !== "function") return window.staryTelefon();

  // Pliki CSV i kopia: Android zapisuje w Dokumentach i otwiera „Udostępnij”; iPhone otwiera „Udostępnij” (tam jest „Zachowaj w Plikach”).
  window.file = async (nazwa, tekst) => {
    let zapisany = false;
    if (android) {
      try {
        await Pliki.writeFile({ path: "Rolnik PAU/" + nazwa, data: tekst, directory: "DOCUMENTS", encoding: "utf8", recursive: true });
        zapisany = true; alert(`Zapisano w telefonie: Dokumenty / Rolnik PAU / ${nazwa}\n\nZa chwilę możesz też wysłać ten plik, np. mailem.`);
      } catch { /* starszy Android: zostaje „Udostępnij” */ }
    }
    try {
      const { uri } = await Pliki.writeFile({ path: nazwa, data: tekst, directory: "CACHE", encoding: "utf8" });
      await Share.share({ title: nazwa, files: [uri] }); return true;
    } catch (e) {
      if (!zapisany && !anulowane(e)) alert("Nie udało się zapisać pliku. Spróbuj jeszcze raz.");
      return zapisany;
    }
  };

  document.getElementById("installCard").hidden = true;
  App.getInfo().then((i) => { document.getElementById("wersja").textContent = i.version; }).catch(() => {});
  if (android) App.addListener("backButton", () => {
    const d = document.getElementById("dlg");
    if (d.open) return d.close();
    if (document.getElementById("tab-dzis").hidden) return window.go("dzis");
    App.exitApp();
  });
})();
