"use strict";
// Gotowe przykłady kroków i wyzwania. Zasada: pierwszy krok ma się zmieścić w 5 minutach.
const KATEGORIE = [
  { id: "nauka", e: "📚", n: "Nauka", p: "np. poprawić matematykę", k: ["Zapisz jedną rzecz, której nie rozumiesz", "Przez 5 minut poczytaj o niej w książce albo zeszycie", "Zrób jedno najłatwiejsze zadanie", "Zapytaj kogoś o to, co nie wychodzi", "Zrób trzy podobne zadania", "Wytłumacz to komuś własnymi słowami"] },
  { id: "ludzie", e: "🤝", n: "Ludzie i odwaga", p: "np. odezwać się w nowej klasie", k: ["Powiedz komuś „cześć”", "Zadaj jednej osobie proste pytanie", "Powiedz komuś coś miłego", "Porozmawiaj z kimś przez 2 minuty", "Zaproponuj komuś coś wspólnego"] },
  { id: "ruch", e: "🏃", n: "Ruch i sport", p: "np. przebiec 5 km", k: ["Przygotuj buty i ubranie", "Wyjdź na 5 minut", "Idź szybkim krokiem 10 minut", "Na zmianę: minuta truchtu, dwie minuty marszu, 4 razy", "Zrób dzień odpoczynku, to też jest krok", "Powtórz i dodaj 5 minut"] },
  { id: "telefon", e: "📵", n: "Mniej telefonu", p: "np. nie brać telefonu do łóżka", k: ["Sprawdź, ile godzin dziennie patrzysz w ekran", "Wyłącz powiadomienia w jednej aplikacji", "Zjedz jeden posiłek bez telefonu", "Odłóż telefon do innego pokoju na 30 minut", "Zostaw telefon na noc poza łóżkiem"] },
  { id: "porzadek", e: "🧹", n: "Porządek i sprawy", p: "np. załatwić zaległe sprawy", k: ["Wypisz wszystko, co wisi nad głową", "Wybierz z listy jedną najmniejszą rzecz", "Pracuj nad nią 5 minut z minutnikiem", "Dokończ ją i skreśl", "Wybierz następną"] },
  { id: "pasja", e: "🎨", n: "Pasja i hobby", p: "np. nauczyć się grać na gitarze", k: ["Zapisz, czego chcesz się nauczyć", "Przygotuj jedną rzecz, która będzie potrzebna", "Poćwicz przez 5 minut", "Poproś kogoś, żeby pokazał Ci jedną sztuczkę", "Poćwicz trzy dni z rzędu po 10 minut", "Pokaż komuś, co już umiesz"] },
  { id: "spokoj", e: "🌿", n: "Spokój i sen", p: "np. spokojniej zasypiać", k: ["Weź 5 spokojnych oddechów", "Zapisz na kartce, co Cię martwi", "Opowiedz o tym komuś, komu ufasz", "Wyjdź na krótki spacer", "Dziś połóż się 15 minut wcześniej"] },
  { id: "inne", e: "⭐", n: "Coś innego", p: "np. uzbierać na coś ważnego", k: ["Zapisz, po czym poznasz, że się udało", "Przygotuj jedną rzecz, która będzie potrzebna", "Zajmij się tym przez 5 minut", "Powtórz to jutro", "Pokaż komuś, co już się udało"] },
];
const dni = (f) => f.map((t, i) => `Dzień ${i + 1}: ${t}`);
// dzienne: najwyżej jeden krok na dobę jest podpowiadany (bez blokady i bez kar)
const WYZWANIA = [
  { id: "godzina", e: "📵", n: "Godzina bez telefonu", o: "Krótka przerwa dla głowy", k: ["Powiedz bliskim, że przez godzinę nie odbierasz", "Wycisz telefon i odłóż go do innego pokoju", "Zajmij się przez godzinę czymś, co lubisz"] },
  { id: "spacer", e: "🚶", n: "Spacer z kimś bliskim", o: "Najlepsze rozmowy są w drodze", k: ["Wybierz osobę, z którą dawno nie było czasu pogadać", "Zaproponuj jej wspólny spacer", "Przejdźcie się razem, telefony w kieszeni"] },
  { id: "ruch7", e: "💪", n: "7 dni ruchu", o: "Codziennie trochę, po swojemu", dzienne: 1, k: dni(["10 minut spaceru", "10 minut rozciągania", "15 minut spaceru", "wejdź po schodach zamiast windą", "15 minut roweru, tańca albo piłki", "20 minut spaceru", "Twój ulubiony ruch"]) },
  { id: "dobro5", e: "❤️", n: "5 dni dobrych słów", o: "Jedno miłe zdanie dziennie", dzienne: 1, k: dni(["powiedz komuś w domu coś miłego", "podziękuj komuś za drobiazg", "pochwal kogoś szczerze", "napisz do kogoś, z kim dawno nie było kontaktu", "powiedz coś dobrego sobie"]) },
  { id: "pokoj", e: "🧹", n: "Porządek w 3 krokach", o: "Bez sprzątania całego dnia", k: ["Odłóż 5 rzeczy na swoje miejsce", "Uporządkuj jedną półkę albo biurko", "Wywietrz pokój i usiądź na chwilę"] },
  { id: "sen5", e: "🌙", n: "5 spokojnych wieczorów", o: "Pół godziny przed snem bez ekranu", dzienne: 1, k: dni(["pół godziny przed snem bez ekranu", "poczytaj kilka stron", "posłuchaj spokojnej muzyki", "zapisz jedną dobrą rzecz z dzisiaj", "wybierz to, co pomogło najbardziej"]) },
  { id: "pomoc", e: "🙌", n: "Pomóż komuś", o: "Mała rzecz, duża różnica", k: ["Rozejrzyj się, komu przydałaby się pomoc", "Zapytaj: „W czym Ci pomóc?”", "Zrób to i zobacz uśmiech"] },
];
// Numery sprawdzone 17.12.2026 na stronach: 116111.pl, centrumwsparcia.pl, brpd.gov.pl, niebieskalinia.info
const TELEFONY = [
  { t: "112", n: "Zagrożenie życia", o: "Gdy Tobie albo komuś grozi niebezpieczeństwo. Dzwoń od razu." },
  { t: "116 111", n: "Telefon zaufania dla dzieci i młodzieży", o: "Bezpłatny i anonimowy." },
  { t: "800 12 12 12", n: "Dziecięcy Telefon Zaufania Rzecznika Praw Dziecka", o: "Bezpłatny." },
  { t: "800 70 2222", n: "Centrum Wsparcia dla dorosłych w kryzysie psychicznym", o: "Bezpłatny, całą dobę." },
  { t: "800 120 002", n: "Niebieska Linia", o: "Dla osób doznających przemocy domowej. Bezpłatny." },
];
// Gdy ktoś wpisze coś niepokojącego, pokazujemy telefony zaufania. Sprawdzanie tylko w telefonie, nic nie jest wysyłane.
const ALARM = /samob[oó]j|zabi[cć] si[eę]|zabij[eę] si[eę]|nie chc[eę] (ju[zż] )?[zż]y[cć]|odebra[cć] sobie [zż]ycie|sko[nń]czy[cć] ze sob[aą]|tn[eę] si[eę]|ci[aą][cć] si[eę]|okalecz|bij[aą] mnie|bije mnie|molest|gwa[lł][tc](?!ow)|przesta[cć] je[sś][cć]\s*$|nic nie je[sś][cć]/i;
const POCHWALY = ["Krok zrobiony. Tak się zdobywa góry!", "Brawo! Jesteś wyżej niż przed chwilą.", "Mały krok, a widok już lepszy.", "To się liczy. Naprawdę.", "Świetnie! Kreska też się cieszy.", "Krok po kroku. Damy radę!"];
