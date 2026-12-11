# Wypożyczalnia sprzętu koła naukowego

[![Testy](https://github.com/kopjujwklej/equipment-rental/actions/workflows/test.yml/badge.svg)](https://github.com/kopjujwklej/equipment-rental/actions/workflows/test.yml)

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
| Next.js | 16.4.6 | A – aplikacja | aplikacja webowa, routing i API REST | App Router (`app/`), strony serwerowe i komponenty klienckie (`"use client"`), segmenty dynamiczne `[id]` (`params` jako `Promise`), Route Handlers (`app/api/**/route.ts`) z `NextResponse` i ciasteczkami, `proxy.ts` (ochrona stron i API), `metadata` i szablon tytułu, `not-found.tsx` / `error.tsx`, `next/link`, `useRouter` / `usePathname` / `useSearchParams` z `<Suspense>`, `next/font` (IBM Plex), `headers()` w `next.config.ts` (nagłówki bezpieczeństwa), `serverExternalPackages`, `output: "standalone"` (Docker) |
| Bootstrap | 5.3.9 | B – UI | wygląd i responsywność interfejsu | siatka (`row`/`col-*`), Navbar z collapse, karty, tabele (`table-responsive`), formularze z walidacją (`is-invalid`, `invalid-feedback`), odznaki, breadcrumb, alerty, Modal, Toast, Pagination, spinnery, klasy `d-none`/`d-md-block`, `stretched-link`, `visually-hidden`, własny motyw przez zmienne `--bs-*` (`app/theme.css`), `bootstrap.bundle` (JS: Modal, Toast, Collapse) |
| Playwright | 1.65.2 | C – testy | testy E2E interfejsu i testy API | `test` / `expect`, lokatory `getByRole` / `getByLabel` / `getByText`, fixture `page` (przeglądarka) i `request` (testy API bez przeglądarki), `webServer` (build + start wersji produkcyjnej z osobną bazą), `globalSetup` (seed i logowanie przez API), `storageState` (sesja opiekuna), `test.use` (testy bez sesji), `test.describe`, trace i zrzut przy błędzie, reporter HTML, uruchamianie na GitHub Actions |

Biblioteki pomocnicze: React 19.3.1 (komponenty, hooki, kontekst), TypeScript 5.9.3, `better-sqlite3` 12.11.1
(baza SQLite), `zod` 4.6.7 (walidacja danych i parametrów – te same schematy na serwerze i w formularzach),
`jose` 6.3.1 (podpisany token sesji opiekuna – standardowy JWT HS256 z datą ważności, bez własnej kryptografii
i bez dodatkowych zależności). Hash hasła liczy wbudowany w Node.js `crypto.scrypt`, bez dodatkowej biblioteki.

Katalog `.claude/skills/` zawiera zewnętrzne skille do Claude Code (pomoc przy projektowaniu interfejsu).
Nie są częścią kodu aplikacji i aplikacja ich nie uruchamia.

## 3. Wymagania

- Node.js 20.9+ (zalecany 22, patrz `.nvmrc`)
- npm
- do testów: przeglądarka Chromium dla Playwrighta (`npx playwright install chromium`)
- opcjonalnie: Docker z Docker Compose – zamiast Node.js na komputerze (patrz [Docker](#docker))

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
| `ADMIN_USER` | login opiekuna |
| `ADMIN_PASSWORD_HASH` | hash hasła opiekuna – wygeneruj: `npm run hash-haslo -- "twoje-haslo"` i wklej wypisaną linię do `.env` |
| `SESSION_SECRET` | klucz podpisu sesji, min. 32 losowe znaki – np. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

Bez trzech zmiennych logowania aplikacja działa w trybie tylko do odczytu (logowanie zwraca błąd konfiguracji).

Pozostałe polecenia: `npm run lint` (ESLint), `npm run typecheck` (`tsc --noEmit`).

### Docker

```bash
docker compose up --build      # http://localhost:3000
docker compose down            # zatrzymanie (dane zostają)
docker compose down -v         # zatrzymanie i USUNIĘCIE bazy
```

- `Dockerfile` – budowanie wieloetapowe: instalacja zależności → `next build` w trybie `standalone`
  (`BUILD_STANDALONE=1`) → mały obraz końcowy `node:22-bookworm-slim` z samym `server.js` i potrzebnymi plikami.
  Aplikacja działa jako użytkownik `nextjs` (uid 1001), nie root.
- `docker-compose.yml` – dane logowania z lokalnego `.env` (`env_file`), baza w nazwanym wolumenie `dane`
  (`/app/data`). Dane przetrwają `docker compose restart` oraz `down` + `up`; znikają dopiero po `down -v`.
- `.dockerignore` – `.env` i pliki bazy nigdy nie trafiają do obrazu.
- Baza w kontenerze startuje pusta (`npm run seed` wymaga narzędzi deweloperskich, których nie ma w obrazie) –
  sprzęt dodaje się przez interfejs po zalogowaniu.

## 5. Uruchomienie testów

```bash
npx playwright install chromium   # jednorazowo – przeglądarka do testów
npm test                          # wszystkie testy (build + start wersji produkcyjnej na porcie 3100)
npm run test:ui                   # tryb interaktywny
```

Testy używają osobnej bazy `data/test.db` (czyszczonej i seedowanej przed każdym przebiegiem) i własnych,
testowych danych logowania opiekuna – nie wymagają pliku `.env`.

### Ciągła integracja (GitHub Actions)

`.github/workflows/test.yml` uruchamia się przy każdym pushu i pull requeście: `npm ci` (z cache npm),
ESLint, `tsc --noEmit`, instalacja Chromium i `npm test`. Gdy testy nie przejdą, raport HTML Playwrighta
i ślady (trace) są do pobrania w zakładce **Actions → wybrany przebieg → Artifacts** (`raport-playwright`).

## 6. API

Wszystkie odpowiedzi są w formacie JSON. Wspólne zasady:

- **Lista:** `{ "data": [...], "page": 1, "pageSize": 10, "total": 42 }`
- **Błąd:** `{ "error": { "message": "...", "fields": { "pole": "komunikat" } } }` – `fields` tylko przy błędach
  dotyczących konkretnych pól (walidacja, część błędów 409).
- `{id}` niebędące dodatnią liczbą całkowitą → **400**. Niepoprawny JSON w treści żądania → **400**.
- Puste parametry zapytania (np. `?kategoria=`) są traktowane jak brak filtra.
- Daty w formacie `YYYY-MM-DD`.
- **Odczyt (GET) jest publiczny. Zmiany (POST, PUT, PATCH, DELETE) wymagają sesji opiekuna** – bez niej **401**
  `{ "error": { "message": "Zaloguj się, aby zmieniać dane" } }`.

### Sesja opiekuna

| Metoda i ścieżka | Działanie | Parametry / treść | Kody |
|---|---|---|---|
| `POST /api/auth/logowanie` | logowanie, ustawia ciasteczko `sesja` (httpOnly, SameSite=Lax, 8 h) | `login`, `haslo` | 200, 400, 401 (zły login lub hasło), 500 (brak konfiguracji w `.env`) |
| `POST /api/auth/wylogowanie` | usuwa ciasteczko sesji | – | 204 |
| `GET /api/auth/sesja` | stan sesji: `{ "zalogowany": true, "login": "..." }` | – | 200 |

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
| `/logowanie` | **Logowanie opiekuna** – po zalogowaniu powrót na stronę, z której przekierowano (`?next=`). |

Strony z formularzami (`/sprzet/nowy`, `/sprzet/[id]/edycja`, `/wypozyczenia/nowe`) są dostępne tylko po zalogowaniu –
bez sesji `proxy.ts` przekierowuje na `/logowanie`. Niezalogowany użytkownik widzi listy i szczegóły, ale bez
przycisków zmieniających dane. W navbarze: „Zaloguj” albo „Wyloguj”.

Nieistniejący adres pokazuje stronę „Nie znaleziono” (`app/not-found.tsx`), nieoczekiwany błąd – stronę
błędu z przyciskiem ponowienia (`app/error.tsx`). Po każdej zmianie danych pojawia się komunikat (toast).

## 7. Bezpieczeństwo

### Audyt zależności (`npm audit`)

| Data | Wynik |
|---|---|
| 2026-12-11, przed poprawką | 1 podatność **low** – `minimatch` 11.0.6–11.0.9 ([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)) |
| 2026-12-11, po `npm audit fix` | `found 0 vulnerabilities` |

Komentarz: `minimatch` był zależnością pośrednią ESLint-a (`@typescript-eslint/typescript-estree`), czyli
narzędzia deweloperskiego, które nie trafia do działającej aplikacji. Mimo to podatność została usunięta
zwykłym `npm audit fix` (zmiana tylko w `package-lock.json`, bez `--force` i bez zmian łamiących zgodność).

### Zastosowane zabezpieczenia

- **Zapytania SQL wyłącznie parametryzowane** (`?` w `db.prepare(...)`). Jedyne fragmenty SQL budowane w kodzie
  to stałe teksty: warunki WHERE z `?` oraz sortowanie wybierane z białej listy `ORDER_BY`
  (`app/api/sprzet/route.ts`) – wartość z URL nigdy nie trafia do treści zapytania. Fraza wyszukiwania w `LIKE`
  ma zneutralizowane znaki `%` i `_` (`likeContains` w `lib/db.ts`).
- **Walidacja na serwerze na każdym endpoincie**, niezależna od formularzy: schematy Zod (`lib/validation.ts`)
  dla treści żądań i parametrów zapytań, `parseId` (id tylko jako dodatnia liczba całkowita) i `readJson`
  (niepoprawny JSON → 400) w `lib/http.ts`.
- **Reguły biznesowe w transakcji** (`db.transaction`) i dodatkowo w bazie: unikalny indeks `jedno_aktywne`
  blokuje dwa aktywne wypożyczenia jednego sprzętu, klucze obce z `ON DELETE RESTRICT`.
- **Nagłówki bezpieczeństwa** (`next.config.ts`, sprawdzane testem `tests/api/naglowki.spec.ts`):
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (bez kamery, mikrofonu, lokalizacji), `Content-Security-Policy` z `frame-ancestors 'none'`,
  `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`; wyłączony nagłówek `X-Powered-By`.
  CSP celowo nie zawiera `script-src` – Next.js wstawia skrypty inline, więc pełna CSP wymagałaby nonce
  generowanego dla każdego żądania ([dokumentacja](https://nextjs.org/docs/app/guides/content-security-policy)).
- **Logowanie opiekuna** (`lib/auth.ts`, `lib/haslo.ts`, `proxy.ts`): hasło tylko jako hash `scrypt` z losową
  solą w `.env`, porównanie w stałym czasie (`timingSafeEqual`), jeden komunikat dla złego loginu i hasła.
  Sesja to JWT podpisany `SESSION_SECRET` (tylko HS256, ważność 8 h) w ciasteczku `httpOnly` (niedostępne dla
  JavaScriptu), `SameSite=Lax` (ochrona przed CSRF), `Secure` przy HTTPS. Ochrona dwuwarstwowa: `proxy.ts`
  (przekierowanie stron, 401 dla API) i dodatkowo `requireSession()` w każdym handlerze zmieniającym dane.
  Parametr `?next=` po logowaniu przyjmuje tylko ścieżki wewnętrzne (ochrona przed open redirect).
- **Ochrona przed XSS**: React ucieka (escape) wszystkie wartości wstawiane do HTML; kod nie używa
  `dangerouslySetInnerHTML`.
- **Sekrety i dane poza repozytorium**: `.env` i pliki bazy (`data/*.db`) są w `.gitignore`;
  `.env.example` zawiera tylko nazwy zmiennych. Historia gita sprawdzona:
  - `git log --all --oneline -- .env "data/*.db"` → brak wyników (pliki nigdy nie zostały zacommitowane),
  - `git log -p --all | grep -i -E "password|secret|api[_-]?key"` → trafienia wyłącznie w dokumentacji
    skilli w `.claude/skills/` (przykłady typu `GEMINI_API_KEY="your-key"`, nazwy pól formularzy) – żadnych
    prawdziwych haseł ani kluczy.
- **Błędy bez szczegółów technicznych**: API zwraca jednolity format `{ error: { message, fields? } }`
  z kodami 400/404/409; nieobsłużony wyjątek w wersji produkcyjnej daje ogólne 500 bez stack trace.

### OWASP Top 10 (2025)

| Kategoria | Jak projekt się do niej odnosi |
|---|---|
| A01 Broken Access Control | Zmiany danych tylko z ważną sesją opiekuna: `proxy.ts` + `requireSession()` w każdym handlerze POST/PUT/PATCH/DELETE (test: POST bez sesji → 401). Odczyt celowo publiczny. Jedna rola (opiekun) – brak podziału uprawnień. |
| A02 Security Misconfiguration | Nagłówki bezpieczeństwa, wyłączony `X-Powered-By`, testy na wersji produkcyjnej (`build` + `start`). |
| A03 Software Supply Chain Failures | `package-lock.json` w repozytorium, `npm audit` bez podatności, minimum zależności (uzasadniana każda nowa). |
| A04 Cryptographic Failures | Hasło opiekuna tylko jako hash `scrypt` (w `.env`, nie w bazie); brak danych płatniczych; jedyne dane osobowe to imię, nazwisko i e-mail. Na produkcji wymagany HTTPS (poza zakresem projektu). |
| A05 Injection | SQL tylko z parametrami `?`, biała lista sortowania, ucieczka znaków `LIKE`, automatyczne escapowanie w React. |
| A06 Insecure Design | Reguły biznesowe sprawdzane na serwerze w transakcji i dodatkowo wymuszane przez bazę (indeks `jedno_aktywne`, klucze obce). |
| A07 Authentication Failures | Hash `scrypt` z solą, porównanie w stałym czasie, ten sam komunikat dla złego loginu i hasła, podpisany token z datą ważności, ciasteczko `httpOnly`. Brak limitu prób logowania – świadome ograniczenie (do dodania przy wdrożeniu publicznym). |
| A08 Software or Data Integrity Failures | Walidacja wszystkich danych wejściowych schematami Zod, zablokowane wersje zależności w lockfile. |
| A09 Security Logging and Alerting Failures | Tylko standardowe logi serwera Next.js – świadome ograniczenie projektu studenckiego. |
| A10 Mishandling of Exceptional Conditions | Każdy błąd ma określony kod (400/404/409) i czytelny komunikat; zły JSON i złe id obsłużone jawnie; UI pokazuje stan błędu z przyciskiem ponowienia. |

## 8. Zrzuty ekranu

Zrzuty wykonane na danych z `npm run seed`, jako zalogowany opiekun (widoczne przyciski akcji i „Wyloguj”).

**Lista sprzętu** (1280 px)

![Lista sprzętu z filtrami i odznakami dostępności](docs/screenshots/01-lista-sprzetu.png)

**Szczegóły sprzętu** – aktywne wypożyczenie i historia (1280 px)

![Szczegóły sprzętu z aktywnym wypożyczeniem i historią](docs/screenshots/02-szczegoly-sprzetu.png)

**Pulpit na telefonie** (375 px) – zwinięte menu, kafelki w dwóch kolumnach, lista przeterminowanych

![Pulpit na telefonie: zwinięte menu, kafelki w dwóch kolumnach i lista przeterminowanych](docs/screenshots/03-pulpit-telefon.png)
