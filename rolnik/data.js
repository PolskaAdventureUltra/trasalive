"use strict";
// Rolnik – PAU: dane stałe. Terminy: stan grudzień 2026, te same co zyskwfirmie.pl/rolnicy.html (zmieniać w obu miejscach).
const CENA = "49 zł / rok";
const WOLNE = 3; // ile darmowych kart gospodarstw zostało; zmniejsz o 1 po dodaniu każdej darmowej karty (Szymon się nie liczy). 0 = aplikacja pokazuje cenę
const MAIL = "kontakt@trasalive.pl";
const LIMIT = { fields: 2, entries: 15 }; // wersja darmowa: pola oraz wpisy razem (prace, opryski, pieniądze)
// Klucz publiczny do sprawdzania kodów pełnej wersji (prywatny jest poza repo; patrz _narzedzia/kod.py)
const PUB = { kty: "EC", crv: "P-256", x: "xXbYcJxnfdoNUQEGh7XVVcmQwdo3TuuUT7QB_6Jy--o", y: "FCip9W-MdjP_avGHEuv_DvgDVN6NAXrBP_8XqOh497E" };
const TERMINY = [
  ["krus", "Składka KRUS", ["2027-01-31", "2027-04-30", "2027-07-31", "2027-10-31"], ""],
  ["rolny", "Rata podatku rolnego", ["2027-03-15", "2027-05-15", "2027-09-15", "2027-11-15"], ""],
  ["akcyza", "Zwrot akcyzy za paliwo: początek naboru", ["2027-02-01"], "sprawdź w gminie"],
  ["doplaty", "Wniosek o dopłaty: początek naboru", ["2027-03-15"], "sprawdź w ARiMR"],
  ["doplaty2", "Wniosek o dopłaty: ostatnie dni", ["2027-05-15"], "sprawdź w ARiMR"],
  ["opryski", "Przenieś papierowe zapisy oprysków z 2027 r. do pliku", ["2028-01-31"], "sprawdź w PIORiN"],
];
// Uprawa → podpowiedź kodu EPPO (puste = rolnik sprawdza w gd.eppo.int)
const UPRAWY = {
  "Pszenica ozima": "TRZAW", "Pszenica jara": "TRZAS", "Jęczmień ozimy": "HORVW", "Jęczmień jary": "HORVS", "Żyto ozime": "SECCW", "Pszenżyto ozime": "TTLWI",
  "Owies": "AVESA", "Kukurydza": "ZEAMX", "Rzepak ozimy": "BRSNW", "Ziemniak": "SOLTU", "Burak cukrowy": "BEAVA", "Marchew": "DAUCS", "Cebula": "ALLCE",
  "Pomidor": "LYPES", "Ogórek": "CUMSA", "Jabłoń": "MABSD", "Wiśnia": "PRNCE", "Truskawka": "FRAAN", "Malina": "RUBID", "Porzeczka czarna": "RIBNI",
  "Soja": "GLXMA", "Słonecznik": "HELAN", "Kapusta biała": "", "Kapusta czerwona": "", "Kalafior": "", "Seler": "", "Burak ćwikłowy": "", "Cukinia": "", "Dynia": "", "Łąka / pastwisko": "",
};
const SMAKI = ["Cebularz lubelski", "Jabłka grójeckie", "Jabłka łąckie", "Śliwka szydłowska", "Suska sechlońska", "Wiśnia nadwiślanka", "Truskawka kaszubska", "Fasola korczyńska", "Fasola wrzawska", "Oscypek", "Bryndza podhalańska", "Ser koryciński swojski", "Kiełbasa lisiecka", "Karp zatorski", "Obwarzanek krakowski", "Chleb prądnicki", "Rogal świętomarciński", "Andruty kaliskie", "Miód kurpiowski", "Miód wrzosowy z Borów Dolnośląskich"];
