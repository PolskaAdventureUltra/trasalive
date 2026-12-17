"use strict";
// Agro – PAU: dane stałe (stan 15.12.2026).
const CENA = "49 zł / rok";
const MAIL = "kontakt@trasalive.pl";
const LIMIT = { rooms: 2, entries: 15 }; // wersja darmowa: pokoje oraz rezerwacje i wpisy razem
// DO UZUPEŁNIENIA po ogłoszeniu w Dz.U.: data wejścia w życie ustawy z 19.11.2026 (druk 2865), np. "2027-01-05".
// Wtedy aplikacja pokaże termin 4 miesięcy na regulamin.
const USTAWA_OD = "";
const PUB = { kty: "EC", crv: "P-256", x: "xXbYcJxnfdoNUQEGh7XVVcmQwdo3TuuUT7QB_6Jy--o", y: "FCip9W-MdjP_avGHEuv_DvgDVN6NAXrBP_8XqOh497E" };
const TERMINY = [
  ["krus", "Składka KRUS", ["2027-01-31", "2027-04-30", "2027-07-31", "2027-10-31"], "jeśli jesteś w KRUS"],
  ["podatek", "Rata podatku rolnego i od nieruchomości", ["2027-03-15", "2027-05-15", "2027-09-15", "2027-11-15"], ""],
];
// Dane obiektu: [klucz, etykieta, podpowiedź, typ, wymagane w regulaminie]
const HOUSE = [
  ["name", "Nazwa obiektu", "np. Agroturystyka Pod Lipą", "", 1], ["addr", "Adres", "ulica lub wieś, kod, poczta"],
  ["person", "Osoba do kontaktu (imię i nazwisko)", "", "", 1], ["tel", "Telefon", "", "tel", 1],
  ["inn", "Przyjazd od", "", "time", 1], ["out", "Wyjazd do", "", "time", 1], ["q1", "Cisza nocna od (według zasad gminy)", "", "time", 1], ["q2", "Cisza nocna do", "", "time", 1],
  ["nr", "Numer ID z centralnego wykazu", "zostaw puste, jeśli jeszcze go nie masz"], ["rules", "Własne zasady, każda w nowej linii", "np. Psy są mile widziane, na smyczy.", "long"],
];
const CHECKS = ["Świeża pościel i ręczniki", "Łazienka: mydło, papier, suchy prysznic", "Ogrzewanie i ciepła woda działają", "Czujka dymu działa, gaśnica na miejscu", "Wolna droga ewakuacyjna", "Apteczka uzupełniona", "Regulamin i adres na wypadek 112 wywieszone", "Woda, herbata, coś lokalnego na powitanie", "Hasło do Wi-Fi na kartce", "Gość wie, jak dojechać"];
const PACKS = ["Śniadanie z produktów od sąsiadów", "Wizyta w gospodarstwie", "Miód prosto z pasieki", "Sery, wędliny lub przetwory", "Kolacja przygotowana przez koło gospodyń", "Rowery lub kajaki", "Ognisko", "Spacer z przewodnikiem", "Miejsce na rower, pranie i wczesne śniadanie"];
