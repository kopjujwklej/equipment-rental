# Prompty dla Claude Code

Wklejaj po jednym prompcie na raz. Po każdym: przeczytaj kod, uruchom, zadaj pytania o niejasne
fragmenty, dopiero potem przejdź dalej. Możesz zaczynać nową sesję przy każdej części –
kontekst jest w `CLAUDE.md` i `docs/SPEC.md`.

Gotowe komendy w projekcie (`.claude/commands/`):
- `/wyjasnij app/api/sprzet/route.ts` – omówienie pliku pod obronę + pytania prowadzącego,
- `/sprawdz 1` – lint, typy, testy i lista kontrolna danej części.

Przydatne w trakcie:
- „Wyjaśnij mi ten plik linijka po linijce, jakbym miał go bronić przed prowadzącym.”
- „Jakie pytania prowadzący może zadać o ten kod? Odpowiedz na nie.”
- „Uprość to – co tu jest zbędne?”

---

## 0. Start projektu

```
Przeczytaj CLAUDE.md i docs/SPEC.md. Nie pisz jeszcze kodu.
Streść w 5–7 punktach, co budujemy, i wypisz pytania lub niejasności w specyfikacji.
Potem zaproponuj plan realizacji części 1 w krokach.
```

Szkielet projektu (package.json, konfiguracja TypeScript/ESLint/Next.js, .gitignore, .env.example,
README) jest już gotowy. Przed tym promptem wykonaj sam: `npm install`, `cp .env.example .env`,
`git init`, podepnij repozytorium zdalne (GitHub/GitLab).

```
Szkielet projektu jest gotowy i zależności zainstalowane. Sprawdź package.json i powiedz,
jakie wersje Next.js, React, better-sqlite3 i zod się zainstalowały oraz czy coś z CLAUDE.md
wymaga dostosowania do tych wersji. Uruchom npm run lint, npm run typecheck i npm run build –
napraw ewentualne błędy konfiguracji. Potwierdź, że npm run dev serwuje stronę startową.
Zrób pierwszy commit „chore: szkielet projektu”.
```

---

## Część 1 – API REST (25 pkt)

### 1.1 Baza danych
```
Zaimplementuj lib/db.ts: połączenie better-sqlite3 (ścieżka z DATABASE_PATH, tworzenie katalogu data/),
PRAGMA foreign_keys = ON, utworzenie schematu z SPEC.md §2 przy starcie, jedno połączenie
współdzielone (singleton odporny na hot reload w dev). Dodaj scripts/seed.ts i skrypt npm run seed
z ~10 sztukami sprzętu w różnych kategoriach i stanach oraz kilkoma wypożyczeniami
(w tym jednym przeterminowanym i jednym zwróconym). Wyjaśnij, dlaczego singleton i po co indeks jedno_aktywne.
```

### 1.2 Walidacja i obsługa błędów
```
Utwórz lib/validation.ts ze schematami Zod dla sprzętu (create/update) i wypożyczenia (create/patch)
wg SPEC.md §4, z komunikatami po polsku. Utwórz lib/http.ts z pomocnikami: jsonError(status, message, fields?),
parseId(param) (400 dla niepoprawnego id), readJson(request) (400 dla złego JSON-a),
zodToFields(error). Bez endpointów na razie.
```

### 1.3 CRUD sprzętu
```
Zaimplementuj app/api/sprzet/route.ts (GET lista, POST) i app/api/sprzet/[id]/route.ts (GET, PUT, DELETE)
wg SPEC.md §3, z polem wyliczanym dostepny. Tylko zapytania parametryzowane.
Obsłuż: 400 walidacja, 404 brak, 409 duplikat numeru seryjnego, 409 usuwanie sprzętu z historią,
409 zmiana stanu wypożyczonego sprzętu, 201 + Location przy tworzeniu, 204 przy usunięciu.
Na razie bez filtrów i stronicowania – lista zwraca format { data, page, pageSize, total }.
Pokaż curl dla każdego przypadku (sukces i błędy) i ich wyniki.
```

### 1.4 CRUD wypożyczeń
```
Zaimplementuj app/api/wypozyczenia/route.ts i app/api/wypozyczenia/[id]/route.ts wg SPEC.md §3–4,
z polem wyliczanym status. Reguły biznesowe sprawdzaj w transakcji (db.transaction), a naruszenie
indeksu jedno_aktywne też mapuj na 409. PATCH obsługuje zarówno edycję, jak i zwrot.
Pokaż curl: wydanie, próba ponownego wydania (409), wydanie uszkodzonego (409),
zły termin (400), zwrot, ponowny zwrot (409), 404.
```

### 1.5 Filtrowanie, sortowanie, stronicowanie
```
Dodaj do GET /api/sprzet parametry q, kategoria, stan, dostepny, sort, page, pageSize,
a do GET /api/wypozyczenia: sprzetId, status, q, page, pageSize – wg SPEC.md §3.
Waliduj parametry Zod-em (400 dla złych). Sortowanie tylko z białej listy kolumn (bez wklejania
wartości z URL do SQL). Pokaż przykładowe curl.
```

### 1.6 README i oddanie części 1
```
Uzupełnij README: opis, instrukcja uruchomienia (npm install, .env, seed, dev), pełna tabela endpointów
z parametrami i kodami, przykład żądania i odpowiedzi (sukces + błąd) dla POST /api/wypozyczenia.
Przejdź przez listę kontrolną części 1 z regulaminu (CRUD, kody, walidacja, trwałość po restarcie)
i potwierdź każdy punkt – zrestartuj serwer i sprawdź, że dane zostały. Commit.
```
Potem sam: `git tag czesc-1 && git push origin czesc-1` i link na Moodle.

---

## Część 2 – Interfejs (30 pkt)

### 2.1 Bootstrap i layout
```
Dodaj bootstrap. Zaimportuj CSS w app/layout.tsx, utwórz app/theme.css z własnym motywem
(nadpisane zmienne --bs-*), komponent kliencki ładujący bootstrap.bundle w useEffect,
responsywny Navbar (Pulpit, Sprzęt, Wypożyczenia) z zaznaczeniem aktywnej strony.
Ustaw lang="pl" i metadane. Wyjaśnij, które komponenty są serwerowe, a które klienckie, i dlaczego.
```

### 2.2 Komponenty wspólne i klient API
```
Utwórz lib/api-client.ts (funkcje fetch do wszystkich endpointów, rzucające błąd z message i fields)
oraz komponenty: LoadingSpinner, ErrorAlert (z przyciskiem „Spróbuj ponownie”), EmptyState,
Pagination, StatusBadge, DostepnoscBadge, ConfirmModal (modal Bootstrap), ToastProvider + useToast.
Wszystko na klasach Bootstrapa, bez dodatkowych bibliotek.
```

### 2.3 Lista i szczegóły sprzętu
```
Zbuduj /sprzet: FilterBar (wyszukiwarka z debounce, kategoria, stan, dostępność, sortowanie),
tabela w table-responsive na desktopie i karty na telefonie (klasy d-none/d-md-block), stronicowanie,
filtry zapisane w query stringu URL. Zbuduj /sprzet/[id]: dane, odznaki, aktywne wypożyczenie,
historia wypożyczeń, przyciski Wypożycz/Zwróć/Edytuj/Usuń (usuń z ConfirmModal i toastem,
409 pokazany jako czytelny komunikat). Obsłuż ładowanie, błąd i 404.
```

### 2.4 Formularze sprzętu
```
Zbuduj SprzetForm używany w /sprzet/nowy i /sprzet/[id]/edycja: walidacja w przeglądarce
(te same reguły co w SPEC §4 – możesz użyć schematów z lib/validation.ts), komunikaty pod polami,
walidacja przy opuszczeniu pola i przy wysyłce, przycisk zablokowany podczas zapisu,
błędy pól z API (fields) i 409 pokazane przy odpowiednich polach. Po zapisie toast i przekierowanie.
```

### 2.5 Wypożyczenia
```
Zbuduj /wypozyczenia (filtr statusu, wyszukiwarka, przeterminowane wyróżnione, akcja „Zwróć”
z potwierdzeniem) i /wypozyczenia/nowe z WypozyczenieForm (select tylko dostępnego sprzętu,
?sprzetId= wstępnie wybiera, domyślna data wydania = dziś, termin = dziś + 7 dni).
Dane odświeżają się po każdej zmianie.
```

### 2.6 Pulpit i dopracowanie
```
Zbuduj pulpit / z kafelkami (karty Bootstrap w siatce) i listą przeterminowanych.
Przejrzyj całą aplikację na szerokości 375 px i 1280 px – popraw układ. Sprawdź etykiety formularzy
i dostępność modali. Dodaj not-found.tsx i error.tsx. Wypisz, co jeszcze nie spełnia
listy kontrolnej części 2.
```

### 2.7 README i oddanie części 2
```
Dopisz do README opis stron aplikacji. Przygotuj katalog docs/screenshots/ i miejsca na 3 zrzuty
(lista sprzętu, szczegóły, widok na telefonie) – zrzuty zrobię sam albo zrób je skryptem Playwright,
jeśli będzie już zainstalowany. Commit.
```
Potem: `git tag czesc-2 && git push origin czesc-2`.

---

## Część 3 – Testy, bezpieczeństwo, produkcja (25 pkt)

### 3.1 Konfiguracja Playwright
```
Zainstaluj Playwright (@playwright/test, tylko Chromium). Skonfiguruj playwright.config.ts:
webServer uruchamiający aplikację z DATABASE_PATH=./data/test.db (najpierw build + start,
żeby testować wersję produkcyjną), globalSetup usuwający i seedujący bazę testową, workers: 1,
baseURL, trace przy błędzie. Dodaj skrypty npm test i npm run test:ui.
```

### 3.2 Testy
```
Napisz testy z SPEC.md §6 (wszystkie 10) w tests/e2e/ i tests/api/. Używaj lokatorów
getByRole/getByLabel zamiast selektorów CSS, nazwy testów po polsku. Każdy test tworzy własne dane
(unikalny numer seryjny), żeby testy były niezależne. Uruchom i doprowadź do zielonego wyniku.
Dla każdego testu napisz jednym zdaniem, jaki błąd w aplikacji by wykrył.
```

### 3.3 Bezpieczeństwo
```
Sprawdź i popraw: .env w .gitignore, .env.example aktualny, brak sekretów w historii gita
(pokaż polecenie i wynik), wszystkie zapytania SQL parametryzowane, walidacja serwerowa na każdym
endpoincie, nagłówki bezpieczeństwa w next.config. Uruchom npm audit, napraw co się da bez
łamania zmian i przygotuj krótki komentarz wyniku do README. Wypisz zastosowane zabezpieczenia
w odniesieniu do OWASP Top 10.
```

### 3.4 (dodatkowe) Logowanie opiekuna
```
Dodaj proste logowanie opiekuna: login i hash hasła z .env (ADMIN_USER, ADMIN_PASSWORD_HASH,
SESSION_SECRET), strona /logowanie, sesja w podpisanym ciasteczku httpOnly (biblioteka jose –
uzasadnij), ochrona stron i endpointów zmieniających dane (w Next.js 16 plik proxy.ts, w starszych
wersjach middleware.ts; dodatkowo sprawdzenie sesji w samych route handlerach). Odczyt może być publiczny.
wylogowanie w navbarze. Zaktualizuj .env.example i testy (zalogowanie w globalSetup przez storageState).
Dodaj test negatywny: POST bez sesji → 401.
```

### 3.5 (dodatkowe) CI i Docker
```
Dodaj .github/workflows/test.yml uruchamiający lint, tsc i testy Playwright przy każdym pushu
(z cache npm i uploadem raportu przy błędzie). Dodaj Dockerfile (output: 'standalone',
wieloetapowy build, użytkownik nie-root) i docker-compose.yml z wolumenem na katalog data/.
Sprawdź, że dane przetrwają restart kontenera.
```

### 3.6 README końcowe i oddanie
```
Uzupełnij README do pełnej struktury z SPEC.md §8, w tym tabelę frameworków z wersjami z package.json
i opisem, jakich elementów każdego użyto. Zbuduj wersję produkcyjną (npm run build && npm start)
i potwierdź działanie. Przejdź przez całą listę kontrolną części 3 i potwierdź każdy punkt. Commit.
```
Potem: `git tag czesc-3 && git push origin czesc-3`. Pamiętaj: oceniany jest stan na 48 h przed prezentacją.

---

## Przygotowanie do prezentacji

```
Przygotuj mi ściągę na 10-minutową prezentację (bez slajdów): scenariusz demonstracji krok po kroku
(dodanie, edycja, usunięcie, błąd walidacji, próba wypożyczenia zajętego sprzętu), polecenie
uruchomienia testów, 2-minutowe omówienie roli Next.js, Bootstrapa i Playwrighta wraz z porównaniem
do alternatyw (Nuxt/SvelteKit, Tailwind/MUI, Cypress/Vitest).
```

```
Zadaj mi po kolei 10 pytań, jakie może zadać prowadzący (framework vs biblioteka, komponent serwerowy
vs kliencki, gdzie jest walidacja i dlaczego nie wystarczy formularz, co sprawdza wybrany test,
jakie dane nie mogą trafić do repo, pytania o konkretne pliki). Po każdej mojej odpowiedzi oceń ją
i uzupełnij.
```
