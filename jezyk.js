"use strict";
// TrasaLive – wspólny wybór języka (PL / EN / DE) dla strony głównej i PAU 2027.
// Kolejność: ?lang=xx > zapisany wybór (localStorage, ten sam klucz co PAU Travel) > język przeglądarki (pl/de, reszta → en).
// Zapisujemy tylko kod języka – żadnych danych osobowych.
(function () {
  const KLUCZ = "trasalive-lang";
  const JEZYKI = ["pl", "en", "de"];

  function wybierzStartowy() {
    let z = "";
    try { z = new URLSearchParams(location.search).get("lang") || localStorage.getItem(KLUCZ) || ""; } catch (e) { /* tryb prywatny */ }
    if (JEZYKI.includes(z)) return z;
    const p = (navigator.language || "pl").slice(0, 2).toLowerCase();
    return p === "pl" || p === "de" ? p : "en";
  }

  // T = { pl: {...}, en: {...}, de: {...} }. Elementy: data-i18n (tekst), data-i18n-html (HTML z własnego słownika),
  // data-i18n-alt, data-i18n-aria, data-i18n-title. Klucze "_title", "_desc" ustawiają tytuł i opis strony.
  window.TLJezyk = function (T, poZmianie) {
    let lang = wybierzStartowy();
    const t = (k) => (T[lang] && k in T[lang] ? T[lang][k] : T.pl[k] ?? k);

    function zastosuj() {
      document.documentElement.lang = lang;
      document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
      document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
      document.querySelectorAll("[data-i18n-alt]").forEach((el) => { el.alt = t(el.dataset.i18nAlt); });
      document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
      document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
      if (T.pl._title) document.title = t("_title");
      const opis = document.querySelector('meta[name="description"]');
      if (opis && T.pl._desc) opis.content = t("_desc");
      document.querySelectorAll(".jezyki button").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
      });
      if (poZmianie) poZmianie(lang);
    }

    document.querySelectorAll(".jezyki button").forEach((b) => {
      b.addEventListener("click", () => {
        lang = b.dataset.lang;
        try { localStorage.setItem(KLUCZ, lang); } catch (e) { /* tryb prywatny */ }
        zastosuj();
      });
    });
    zastosuj();
    return { t, lang: () => lang };
  };
})();
