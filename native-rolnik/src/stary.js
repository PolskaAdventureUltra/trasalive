"use strict";
// Zbyt stary Android System WebView (przed wersją 80) nie rozumie kodu aplikacji i pokazałby martwy ekran.
// Ten plik ładuje się pierwszy i MUSI być napisany po staremu (ES5: var, function, bez ?. => `` const).
// natywne.js ustawia window.ROLNIK_DZIALA; jeśli go nie ma po załadowaniu strony, pokazujemy, co zaktualizować.
window.staryTelefon = function () {
  if (document.getElementById("stary")) return;
  var el = function (t, tekst, href) { var e = document.createElement(t); e.textContent = tekst; if (href) { e.href = href; e.target = "_blank"; e.className = "btn primary"; } return e; };
  var sklep = "https://play.google.com/store/apps/details?id=", w = /Chrome\/(\d+)/.exec(navigator.userAgent), b = document.createElement("div");
  b.id = "stary"; b.setAttribute("role", "alert");
  b.appendChild(el("h1", "Telefon wymaga aktualizacji"));
  b.appendChild(el("p", "Aplikacja Rolnik – PAU nie może się uruchomić, bo składnik telefonu „Android System WebView” jest za stary. Aktualizacja jest bezpłatna i trwa kilka minut."));
  b.appendChild(el("a", "1. Zaktualizuj Android System WebView", sklep + "com.google.android.webview"));
  b.appendChild(el("a", "2. Zaktualizuj Chrome", sklep + "com.android.chrome"));
  b.appendChild(el("p", "Potem zamknij aplikację i otwórz ją ponownie. Twoje wpisy zostają w telefonie – nie odinstalowuj aplikacji."));
  b.appendChild(el("small", "Nie pomogło? Napisz: kontakt@trasalive.pl" + (w ? " (podaj: WebView " + w[1] + ")" : "")));
  document.body.appendChild(b);
  console.log("ROLNIK_STARY_WEBVIEW");
};
window.addEventListener("load", function () { if (!window.ROLNIK_DZIALA) window.staryTelefon(); });
