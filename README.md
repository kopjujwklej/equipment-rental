# Wypożyczalnia sprzętu koła naukowego

Projekt zaliczeniowy z przedmiotu **Frameworki programowania** (Informatyka, sem. VII, 2026/2027).

## 1. Opis projektu

Aplikacja dla członków i opiekunów koła naukowego, którzy współdzielą sprzęt (płytki Arduino, mierniki,
kamery itp.). Opiekun prowadzi ewidencję sprzętu, rejestruje wydania i zwroty. Aplikacja pokazuje,
co jest dostępne i kto przekroczył termin zwrotu, oraz blokuje ponowne wydanie wypożyczonego przedmiotu.

**Najważniejsze funkcje:**

- ewidencja sprzętu (dodawanie, edycja, usuwanie) z kategorią, numerem seryjnym i stanem technicznym,
- rejestrowanie wydań i zwrotów sprzętu z terminem zwrotu,
- wyliczana dostępność sprzętu (`dostepny`) i status wypożyczenia (`aktywne` / `przeterminowane` / `zwrocone`),
- reguły biznesowe: nie można wydać sprzętu już wypożyczonego ani niesprawnego, zwrócić czegoś dwa razy,
  usunąć sprzętu z historią wypożyczeń ani oznaczyć wypożyczonego sprzętu jako uszkodzonego,
- wyszukiwanie, filtrowanie, sortowanie i stronicowanie list,
- walidacja wszystkich danych po stronie serwera z komunikatami po polsku.

## 2. Wykorzystane frameworki

| Nazwa | Wersja | Kategoria | Rola w projekcie | Wykorzystane elementy |
|---|---|---|---|---|
| Next.js | 16.4.6 | A – aplikacja | aplikacja webowa i API REST | App Router, Route Handlers (`app/api/**/route.ts`), segmenty dynamiczne `[id]`, `NextResponse` |
| Bootstrap | 5.3.9 | B – UI | wygląd i responsywność interfejsu | siatka (`row`/`col-*`), Navbar, karty, tabele (`table-responsive`), formularze z walidacją (`is-invalid`, `invalid-feedback`), odznaki, Modal, Toast, Pagination, placeholdery, klasy `d-none`/`d-md-block`, własny motyw przez zmienne `--bs-*` (`app/theme.css`), `bootstrap.bundle` (JS) |
| Playwright | | C – testy | _(część 3)_ | |

Biblioteki pomocnicze: `better-sqlite3` (baza SQLite), `zod` 4 (walidacja danych i parametrów).

Katalog `.claude/skills/` zawiera zewnętrzne skille do Claude Code (pomoc przy projektowaniu interfejsu).
Nie są częścią kodu aplikacji i aplikacja ich nie uruchamia.

## 3. Wymagania

- Node.js 20.9+ (zalecany 22, patrz `.nvmrc`)
- npm

## 4. Instalacja i uruchomienie

```bash
npm install                 # zależności
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm run seed                # przykładowe dane: 10 sztuk sprzętu, 5 wypożyczeń
npm run dev                 # http://localhost:3000
```

Uwaga: `npm run seed` **usuwa wszystkie dane** z bazy i wstawia przykładowe od nowa.
Plik bazy i katalog `data/` tworzą się same przy pierwszym uruchomieniu.

Wersja produkcyjna: `npm run build && npm start`.

| Zmienna | Opis |
|---|---|
| `DATABASE_PATH` | ścieżka do pliku bazy SQLite (domyślnie `./data/app.db`) |

Pozostałe polecenia: `npm run lint` (ESLint), `npm run typecheck` (`tsc --noEmit`).

## 5. Uruchomienie testów

_(część 3)_

## 6. API

Wszystkie odpowiedzi są w formacie JSON. Wspólne zasady:

- **Lista:** `{ "data": [...], "page": 1, "pageSize": 10, "total": 42 }`
- **Błąd:** `{ "error": { "message": "...", "fields": { "pole": "komunikat" } } }` – `fields` tylko przy błędach
  dotyczących konkretnych pól (walidacja, część błędów 409).
- `{id}` niebędące dodatnią liczbą całkowitą → **400**. Niepoprawny JSON w treści żądania → **400**.
- Puste parametry zapytania (np. `?kategoria=`) są traktowane jak brak filtra.
- Daty w formacie `YYYY-MM-DD`.

### Sprzęt

| Metoda i ścieżka | Działanie | Parametry / treść | Kody |
|---|---|---|---|
| `GET /api/sprzet` | lista sprzętu z polem `dostepny` | `q` – fraza w nazwie lub numerze seryjnym<br>`kategoria` – `mikrokontrolery`, `pomiarowe`, `foto-wideo`, `komputery`, `inne`<br>`stan` – `sprawny`, `uszkodzony`, `w_naprawie`<br>`dostepny` – `true` / `false`<br>`sort` – `nazwa` (domyślnie), `-nazwa`, `utworzono`, `-utworzono`<br>`page` (domyślnie 1), `pageSize` (domyślnie 10, max 50) | 200, 400 |
| `POST /api/sprzet` | dodanie sprzętu | `nazwa` (2–100 znaków), `kategoria`, `numer_seryjny` (3–50 znaków, `A-Z a-z 0-9 -`, unikalny), `stan` (opcjonalny, domyślnie `sprawny`), `opis` (opcjonalny, max 500) | 201 + `Location`, 400, 409 (zajęty numer seryjny) |
| `GET /api/sprzet/{id}` | szczegóły + `dostepny` + `aktywne_wypozyczenie` (lub `null`) | – | 200, 400, 404 |
| `PUT /api/sprzet/{id}` | pełna edycja | jak w `POST`, ale `stan` wymagany | 200, 400, 404, 409 (zajęty numer seryjny; zmiana stanu na inny niż `sprawny`, gdy sprzęt jest wypożyczony) |
| `DELETE /api/sprzet/{id}` | usunięcie | – | 204, 400, 404, 409 (sprzęt ma historię wypożyczeń) |

### Wypożyczenia

| Metoda i ścieżka | Działanie | Parametry / treść | Kody |
|---|---|---|---|
| `GET /api/wypozyczenia` | lista z nazwą sprzętu (`sprzet_nazwa`) i polem `status`, od najnowszych | `sprzetId` – id sprzętu<br>`status` – `aktywne`, `przeterminowane`, `zwrocone`<br>`q` – fraza w osobie lub e-mailu<br>`page`, `pageSize` (jak wyżej) | 200, 400 |
| `POST /api/wypozyczenia` | wydanie sprzętu | `sprzet_id`, `osoba` (2–100 znaków), `email`, `data_wydania`, `termin_zwrotu` (≥ `data_wydania`), `uwagi` (opcjonalne, max 500) | 201 + `Location`, 400, 404 (brak sprzętu), 409 (sprzęt wypożyczony / uszkodzony / w naprawie) |
| `GET /api/wypozyczenia/{id}` | szczegóły | – | 200, 400, 404 |
| `PATCH /api/wypozyczenia/{id}` | częściowa edycja lub zwrot | dowolne z: `osoba`, `email`, `termin_zwrotu`, `uwagi` (`null` czyści), `data_zwrotu` (= zwrot); daty ≥ `data_wydania` | 200, 400, 404, 409 (wypożyczenie już zwrócone) |
| `DELETE /api/wypozyczenia/{id}` | usunięcie błędnego wpisu | – | 204, 400, 404 |

Pola wyliczane (nie są zapisane w bazie, liczy je zapytanie SQL przy każdym odczycie):

- `dostepny` = stan `sprawny` i brak niezwróconego wypożyczenia,
- `status` = `zwrocone`, gdy jest `data_zwrotu`; `przeterminowane`, gdy `termin_zwrotu` minął; inaczej `aktywne`.

### Przykład: `POST /api/wypozyczenia`

**Sukces – wydanie sprzętu**

```bash
curl -i -X POST http://localhost:3000/api/wypozyczenia \
  -H "Content-Type: application/json" \
  -d '{"sprzet_id":8,"osoba":"Anna Nowak","email":"anna@example.com","data_wydania":"2026-12-01","termin_zwrotu":"2026-12-08"}'
```

```http
HTTP/1.1 201 Created
Location: /api/wypozyczenia/8
Content-Type: application/json

{"id":8,"sprzet_id":8,"osoba":"Anna Nowak","email":"anna@example.com","data_wydania":"2026-12-01",
 "termin_zwrotu":"2026-12-08","data_zwrotu":null,"uwagi":null,
 "sprzet_nazwa":"Laptop Lenovo ThinkPad T14","status":"aktywne"}
```

**Błąd – ten sam sprzęt wydany ponownie**

```http
HTTP/1.1 409 Conflict

{"error":{"message":"Sprzęt jest już wypożyczony","fields":{"sprzet_id":"Ten sprzęt jest już wypożyczony"}}}
```

**Błąd – niepoprawne dane**

```bash
curl -i -X POST http://localhost:3000/api/wypozyczenia \
  -H "Content-Type: application/json" \
  -d '{"sprzet_id":8,"osoba":"A","email":"anna@","data_wydania":"2026-12-08","termin_zwrotu":"2026-12-01"}'
```

```http
HTTP/1.1 400 Bad Request

{"error":{"message":"Niepoprawne dane","fields":{
  "osoba":"Imię i nazwisko musi mieć od 2 do 100 znaków",
  "email":"Niepoprawny adres e-mail",
  "termin_zwrotu":"Termin zwrotu nie może być wcześniejszy niż data wydania"}}}
```

Zwrot sprzętu: `PATCH /api/wypozyczenia/8` z treścią `{"data_zwrotu":"2026-12-05"}` → 200 i `"status":"zwrocone"`;
ponowny zwrot → 409 `"To wypożyczenie zostało już zwrócone"`.

> **Windows / Git Bash:** polskie znaki w `curl -d '...'` mogą zostać wysłane w złym kodowaniu.
> Treść z polskimi znakami najlepiej zapisać w pliku UTF-8 i wysłać przez `--data-binary @plik.json`.

### Strony aplikacji

Interfejs pobiera i zmienia dane wyłącznie przez powyższe API (`fetch` w `lib/api-client.ts`).
Każda strona obsługuje stan ładowania, błąd (z przyciskiem „Spróbuj ponownie”) i pustą listę.

| Adres | Zawartość |
|---|---|
| `/` | **Pulpit** – kafelki z liczbą sprzętu, dostępnego sprzętu, wypożyczeń w terminie i przeterminowanych (kliknięcie otwiera przefiltrowaną listę) oraz lista przeterminowanych wypożyczeń z liczbą dni spóźnienia. |
| `/sprzet` | **Lista sprzętu** – wyszukiwarka (z opóźnieniem 300 ms), filtry kategorii, stanu i dostępności, sortowanie, stronicowanie. Filtry są zapisane w adresie URL, więc link do przefiltrowanej listy można skopiować. Na komputerze tabela, na telefonie karty. |
| `/sprzet/nowy` | **Dodawanie sprzętu** – formularz z walidacją przy opuszczeniu pola i przy wysyłce; błędy z API (np. zajęty numer seryjny) pokazane przy polach. |
| `/sprzet/[id]` | **Szczegóły sprzętu** – dane, odznaki stanu i dostępności, aktywne wypożyczenie, historia wypożyczeń ze stronicowaniem. Przyciski Wypożycz / Zwróć / Edytuj / Usuń; zwrot i usunięcie wymagają potwierdzenia w oknie modalnym. |
| `/sprzet/[id]/edycja` | **Edycja sprzętu** – ten sam formularz co przy dodawaniu, wypełniony aktualnymi danymi. |
| `/wypozyczenia` | **Lista wypożyczeń** – filtr statusu, wyszukiwarka po osobie i e-mailu, stronicowanie; przeterminowane wyróżnione kolorem i tekstem; akcja „Zwróć” z potwierdzeniem. |
| `/wypozyczenia/nowe` | **Wydanie sprzętu** – lista wyboru zawiera tylko dostępny sprzęt, `?sprzetId=` wybiera go wstępnie, domyślnie data wydania = dziś, termin zwrotu = dziś + 7 dni. |

Nieistniejący adres pokazuje stronę „Nie znaleziono” (`app/not-found.tsx`), nieoczekiwany błąd – stronę
błędu z przyciskiem ponowienia (`app/error.tsx`). Po każdej zmianie danych pojawia się komunikat (toast).

## 7. Bezpieczeństwo

_(część 3 – wynik `npm audit` z komentarzem, zastosowane zabezpieczenia)_

## 8. Zrzuty ekranu

Zrzuty wykonane na danych z `npm run seed`.

**Lista sprzętu** (1280 px)

![Lista sprzętu z filtrami i odznakami dostępności](docs/screenshots/01-lista-sprzetu.png)

**Szczegóły sprzętu** – aktywne wypożyczenie i historia (1280 px)

![Szczegóły sprzętu z aktywnym wypożyczeniem i historią](docs/screenshots/02-szczegoly-sprzetu.png)

**Pulpit na telefonie** (375 px)

![Pulpit na telefonie: kafelki w dwóch kolumnach i lista przeterminowanych](docs/screenshots/03-pulpit-telefon.png)
