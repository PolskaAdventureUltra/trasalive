"use strict";
// Twoja droga – PAU: przystanki na schematycznej trasie wyzwania. Opisy i smaki sprawdzone 17.12.2026.
const PRZYSTANKI = [
  { n: "Lublin", w: [51.25, 22.57], e: "🏰", m: "Początek drogi. Przejdź przez Bramę Krakowską na Stare Miasto.", s: "Cebularz lubelski" },
  { n: "Chełm", w: [51.13, 23.47], e: "⛏️", m: "Pod miastem ciągną się korytarze dawnej kopalni kredy." },
  { n: "Roztocze", w: [50.45, 23.4], e: "🌲", m: "Łagodne wzgórza, lasy i szumy na Tanwi, czyli małe progi wodne.", s: "Pieróg biłgorajski" },
  { n: "Przemyśl", w: [49.78, 22.77], e: "🔔", m: "Miasto nad Sanem, znane z fortów, dzwonów i fajek.", s: "Proziaki" },
  { n: "Bieszczady", w: [49.07, 22.73], e: "⛰️", m: "Połoniny i Tarnica, najwyższy szczyt polskich Bieszczadów.", s: "Fuczki, łemkowskie placki z kiszoną kapustą" },
  { n: "Tatry", w: [49.25, 19.93], e: "🏔️", m: "Giewont z krzyżem na szczycie. Tu uczysz się cierpliwości.", s: "Oscypek" },
  { n: "Karkonosze", w: [50.74, 15.74], e: "🌬️", m: "Śnieżka, najwyższy szczyt Sudetów. Często mocno tu wieje.", s: "Miód wrzosowy z Borów Dolnośląskich" },
  { n: "Ziemia Lubuska", w: [52.05, 14.75], e: "🍇", m: "Lasy, jeziora i winnice. Dobre miejsce na spokojniejszy odcinek." },
  { n: "Świnoujście", w: [53.91, 14.25], e: "🌊", m: "Morze! Latarnia w Świnoujściu jest najwyższa na polskim wybrzeżu.", s: "Świeża bałtycka ryba" },
  { n: "Łeba", w: [54.76, 17.55], e: "🏜️", m: "Ruchome wydmy wędrują jak Ty: powoli, ale bez przerwy.", s: "Truskawka kaszubska" },
  { n: "Gdańsk", w: [54.35, 18.65], e: "⚓", m: "Stary Żuraw nad Motławą i zapach portu.", s: "Śledź po kaszubsku" },
  { n: "Suwalszczyzna", w: [54.1, 22.93], e: "💧", m: "Jezioro Hańcza, najgłębsze w Polsce.", s: "Kartacze i sękacz" },
  { n: "Białowieża", w: [52.7, 23.87], e: "🦬", m: "Puszcza, w której żyją żubry.", s: "Ser koryciński z Podlasia" },
  // mniejsze miasta po drodze, żeby następny cel był blisko
  { n: "Świdnik", w: [51.22, 22.7], e: "📍" },
  { n: "Piaski", w: [51.14, 22.86], e: "📍" },
  { n: "Hrubieszów", w: [50.8, 23.89], e: "📍" },
  { n: "Dukla", w: [49.56, 21.68], e: "📍" },
  { n: "Krynica-Zdrój", w: [49.42, 20.96], e: "📍" },
  { n: "Cieszyn", w: [49.75, 18.63], e: "📍" },
  { n: "Kudowa-Zdrój", w: [50.44, 16.24], e: "📍" },
  { n: "Zgorzelec", w: [51.15, 15.0], e: "📍" },
  { n: "Słubice", w: [52.35, 14.56], e: "📍" },
  { n: "Szczecin", w: [53.43, 14.55], e: "📍" },
  { n: "Kołobrzeg", w: [54.18, 15.58], e: "📍" },
  { n: "Ustka", w: [54.58, 16.86], e: "📍" },
  { n: "Braniewo", w: [54.38, 19.82], e: "📍" },
  { n: "Gołdap", w: [54.31, 22.3], e: "📍" },
  { n: "Augustów", w: [53.84, 22.98], e: "📍" },
  { n: "Terespol", w: [52.07, 23.62], e: "📍" },
  { n: "Włodawa", w: [51.55, 23.55], e: "📍" },
];
const PYTANIA = [
  { k: "jak", t: "Jak lubisz się ruszać?", p: "Możesz wybrać kilka.", wiele: 1, o: [["spacer", "🚶", "Spacer"], ["bieg", "🏃", "Bieg"], ["rower", "🚲", "Rower"], ["woda", "🛶", "Pływanie, kajak"], ["wozek", "🧑‍🦽", "Na wózku"], ["bieznia", "🏠", "Bieżnia lub rowerek w domu"]] },
{ k: "tydz", t: "Ile kilometrów w tygodniu to dla Ciebie realne?", p: "Policz też spacery i drogę do sklepu. Zawsze możesz to zmienić.", o: [["5", "🌤️", "5 km"], ["10", "🥾", "10 km"], ["20", "🎒", "20 km"], ["40", "🔥", "40 km"]] },
  { k: "stop", t: "Co najczęściej Cię zatrzymuje?", o: [["czas", "⏰", "Ciągle brakuje czasu"], ["sila", "🔋", "Zmęczenie"], ["ludzie", "👀", "Myśl, co powiedzą inni"], ["zryw", "🎢", "Zaczynam, a potem odpuszczam"]] },
];
const NAZWY = { spacer: "Spacer", bieg: "Spokojny bieg", rower: "Rower", woda: "Pływanie lub kajak", wozek: "Przejażdżka na wózku", bieznia: "Bieżnia lub rowerek" };
// [nazwa, km/h do przeliczeń, MET = wysiłek wg 2024 Adult Compendium of Physical Activities (pacompendium.com)]. Wózek: brak pewnej wartości, więc nie liczymy kalorii.
const TEMPO = { spacer: ["Spacer", 5, 3.8], bieg: ["Bieg", 8, 8.5], rower: ["Rower", 15, 5.8], woda: ["Kajak", 5, 5], wozek: ["Wózek", 4, 0] };
const CO2 = 107; // g/km, średnia nowych aut w UE w 2024 r. (EEA, pomiar laboratoryjny; w ruchu zwykle więcej)
const WHO = 150; // min umiarkowanego ruchu w tygodniu dla dorosłych (WHO 2020); intensywny liczy się podwójnie
const KROKI = 1300; // na km pieszo, w przybliżeniu
// Hart ducha: małe zadanie na dziś, dobrane do tego, co zatrzymuje
const HART = {
  czas: ["Wpisz swój ruch do kalendarza jak ważne spotkanie.", "Powiedz dziś „nie” jednej rzeczy, która nie jest Twoja.", "Odłóż telefon na czas ruchu."],
  sila: ["Zrób tylko połowę planu. Połowa też jest drogą.", "Połóż się dziś 20 minut wcześniej.", "Wyjdź na powietrze, nawet na 3 minuty."],
  ludzie: ["Zrób dziś coś po swojemu, nie pytając nikogo o zdanie.", "Gdy ktoś naciska, powiedz: „Zastanowię się”.", "Pomyśl o jednej osobie, która Ci kibicuje. Napisz do niej."],
  zryw: ["Zrób dziś mniej, niż możesz. Jutro będzie łatwiej wrócić.", "Przygotuj buty już wieczorem.", "Opuszczony dzień? Nic nie tracisz. Zrób jeden mały krok."],
};
