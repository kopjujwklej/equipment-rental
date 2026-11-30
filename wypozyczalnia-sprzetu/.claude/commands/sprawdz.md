---
description: Sprawdź projekt (lint, typy, testy) i listę kontrolną bieżącej części
argument-hint: [1 | 2 | 3]
---

1. Uruchom `npm run lint` i `npm run typecheck`. Jeśli istnieje skrypt `test`, uruchom też `npm test`.
2. Napraw tylko oczywiste błędy; o pozostałych napisz, zanim cokolwiek zmienisz.
3. Przejdź przez listę kontrolną części $ARGUMENTS z regulaminu (poniżej) i przy każdym punkcie
   napisz ✅ / ❌ z krótkim dowodem (polecenie, plik, wynik curl).

**Część 1:** wszystkie cztery operacje CRUD działają i zwracają właściwe kody HTTP; niepoprawne dane
są odrzucane z czytelnym komunikatem; dane nie znikają po ponownym uruchomieniu; README zawiera listę
endpointów, przykład żądania i odpowiedzi oraz instrukcję uruchomienia.

**Część 2:** co najmniej 3 strony z nawigacją, w tym strona dynamiczna; każdą operację CRUD da się
wykonać z interfejsu; komunikaty przy ładowaniu i błędzie; formularz z walidacją; komponenty
wielokrotnego użytku; aplikacja czytelna na telefonie; README z opisem stron i 2–3 zrzutami ekranu.

**Część 3:** co najmniej 5 testów, w tym scenariusz negatywny – wszystkie przechodzą; `.env` w `.gitignore`,
w repozytorium `.env.example`; brak sekretów w historii gita; walidacja po stronie serwera;
audyt zależności opisany w README; wersja produkcyjna buduje się i uruchamia; README kompletne (8 sekcji).

Na końcu przypomnij polecenie tagowania tej części (sam go nie wykonuj).
