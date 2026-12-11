# Specyfikacja – Wypożyczalnia sprzętu koła naukowego

## 1. Opis

Aplikacja dla członków i opiekunów koła naukowego, którzy współdzielą sprzęt (płytki Arduino,
mierniki, kamery, drony itp.). Opiekun prowadzi ewidencję sprzętu, rejestruje wydania i zwroty.
Aplikacja pokazuje, co jest dostępne i kto przekroczył termin zwrotu, oraz blokuje ponowne
wydanie wypożyczonego lub niesprawnego przedmiotu.

## 2. Model danych (SQLite)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sprzet (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nazwa         TEXT NOT NULL,
  kategoria     TEXT NOT NULL,
  numer_seryjny TEXT NOT NULL UNIQUE,
  stan          TEXT NOT NULL DEFAULT 'sprawny'
                CHECK (stan IN ('sprawny','uszkodzony','w_naprawie')),
  opis          TEXT,
  utworzono     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wypozyczenie (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sprzet_id     INTEGER NOT NULL REFERENCES sprzet(id) ON DELETE RESTRICT,
  osoba         TEXT NOT NULL,
  email         TEXT NOT NULL,
  data_wydania  TEXT NOT NULL,
  termin_zwrotu TEXT NOT NULL,
  data_zwrotu   TEXT,                -- NULL = sprzęt jeszcze nie oddany
  uwagi         TEXT
);

-- najwyżej jedno aktywne wypożyczenie na przedmiot (zabezpieczenie na poziomie bazy)
CREATE UNIQUE INDEX IF NOT EXISTS jedno_aktywne
  ON wypozyczenie(sprzet_id) WHERE data_zwrotu IS NULL;
```

**Pola wyliczane (nie zapisywane w bazie):**
- `dostepny` (sprzęt) = `stan = 'sprawny'` i brak wypożyczenia z `data_zwrotu IS NULL`.
- `status` (wypożyczenie) = `zwrocone` gdy `data_zwrotu` ustawiona; `przeterminowane` gdy brak zwrotu
  i `termin_zwrotu < dzisiaj`; w przeciwnym razie `aktywne`.

**Kategorie** (stała lista w kodzie): `mikrokontrolery`, `pomiarowe`, `foto-wideo`, `komputery`, `inne`.

## 3. API REST

Wszystkie odpowiedzi w JSON.
Błąd: `{ "error": { "message": "...", "fields": { "pole": "komunikat" } } }` (`fields` tylko przy walidacji).
Lista: `{ "data": [...], "page": 1, "pageSize": 10, "total": 42 }`.

### Sprzęt

| Metoda i ścieżka | Działanie | Kody |
|---|---|---|
| `GET /api/sprzet` | lista; parametry: `q` (nazwa/nr seryjny), `kategoria`, `stan`, `dostepny` (`true`/`false`), `sort` (`nazwa`, `-nazwa`, `utworzono`, `-utworzono`), `page`, `pageSize` (max 50) | 200, 400 |
| `POST /api/sprzet` | dodanie | 201 + nagłówek `Location`, 400, 409 |
| `GET /api/sprzet/{id}` | szczegóły + `dostepny` + aktywne wypożyczenie (jeśli jest) | 200, 404 |
| `PUT /api/sprzet/{id}` | pełna edycja | 200, 400, 404, 409 |
| `DELETE /api/sprzet/{id}` | usunięcie; 409 gdy sprzęt ma historię wypożyczeń | 204, 404, 409 |

### Wypożyczenia

| Metoda i ścieżka | Działanie | Kody |
|---|---|---|
| `GET /api/wypozyczenia` | lista z nazwą sprzętu; parametry: `sprzetId`, `status` (`aktywne`, `przeterminowane`, `zwrocone`), `q` (osoba/e-mail), `page`, `pageSize` | 200, 400 |
| `POST /api/wypozyczenia` | wydanie sprzętu | 201, 400, 404 (brak sprzętu), 409 |
| `GET /api/wypozyczenia/{id}` | szczegóły | 200, 404 |
| `PATCH /api/wypozyczenia/{id}` | częściowa edycja (np. termin, uwagi) lub zwrot (`data_zwrotu`) | 200, 400, 404, 409 |
| `DELETE /api/wypozyczenia/{id}` | usunięcie błędnego wpisu | 204, 404 |

`id` niebędące dodatnią liczbą całkowitą → 400. Niepoprawny JSON w body → 400.

### Przykład

```http
POST /api/wypozyczenia
Content-Type: application/json

{ "sprzet_id": 3, "osoba": "Anna Nowak", "email": "anna@example.com",
  "data_wydania": "2026-12-01", "termin_zwrotu": "2026-12-08" }
```
```http
HTTP/1.1 201 Created
{ "id": 12, "sprzet_id": 3, "osoba": "Anna Nowak", "email": "anna@example.com",
  "data_wydania": "2026-12-01", "termin_zwrotu": "2026-12-08", "data_zwrotu": null,
  "uwagi": null, "status": "aktywne" }
```
```http
HTTP/1.1 409 Conflict
{ "error": { "message": "Sprzęt jest już wypożyczony" } }
```

## 4. Reguły walidacji (serwer – obowiązkowo)

**Sprzęt:** `nazwa` 2–100 znaków; `kategoria` z listy; `numer_seryjny` 3–50 znaków, `[A-Za-z0-9-]`,
unikalny (409); `stan` z listy; `opis` opcjonalny, max 500 znaków. Teksty przycinane (`trim`).

**Wypożyczenie:** `sprzet_id` istniejący (404); `osoba` 2–100 znaków; `email` poprawny format;
daty w formacie `YYYY-MM-DD` i poprawne kalendarzowo; `termin_zwrotu >= data_wydania`;
`data_zwrotu >= data_wydania`; `uwagi` max 500 znaków.

**Reguły biznesowe (409):**
- nie można wydać sprzętu, który ma aktywne wypożyczenie,
- nie można wydać sprzętu w stanie `uszkodzony` / `w_naprawie`,
- nie można zmienić stanu sprzętu na inny niż `sprawny`, gdy jest wypożyczony (najpierw zwrot),
- nie można zwrócić już zwróconego wypożyczenia,
- nie można usunąć sprzętu z historią wypożyczeń.

## 5. Interfejs (część 2)

| Ścieżka | Zawartość |
|---|---|
| `/` | pulpit: liczba sprzętu, dostępnego, aktywnych i przeterminowanych wypożyczeń; lista przeterminowanych |
| `/sprzet` | tabela/karty sprzętu, wyszukiwarka, filtry (kategoria, stan, dostępność), sortowanie, stronicowanie |
| `/sprzet/nowy` | formularz dodania |
| `/sprzet/[id]` | **strona dynamiczna**: szczegóły, odznaka dostępności, historia wypożyczeń, przyciski: Wypożycz / Zwróć / Edytuj / Usuń |
| `/sprzet/[id]/edycja` | formularz edycji |
| `/wypozyczenia` | lista z filtrem statusu, wyróżnienie przeterminowanych, akcja „Zwróć” |
| `/wypozyczenia/nowe` | formularz wydania (opcjonalnie `?sprzetId=` wstępnie wybiera sprzęt; lista tylko dostępnych) |

**Komponenty wielokrotnego użytku** (`components/`): `Navbar`, `SprzetForm`, `WypozyczenieForm`,
`StatusBadge`, `DostepnoscBadge`, `ConfirmModal`, `ToastProvider` / `useToast`, `Pagination`,
`LoadingSpinner`, `ErrorAlert`, `EmptyState`, `FilterBar`.

**Wymagania UI:**
- walidacja formularzy w przeglądarce: komunikaty pod polami (`is-invalid` + `invalid-feedback`),
  przycisk zapisu zablokowany w trakcie wysyłania; błędy pól z API (`fields`) też pokazywane pod polami,
- stany: ładowanie (spinner), błąd (alert z przyciskiem „Spróbuj ponownie”), pusta lista,
- potwierdzenie przed usunięciem (modal Bootstrap), toast „Zapisano” / „Usunięto”,
- odświeżenie danych po każdej zmianie,
- responsywność: siatka Bootstrap, navbar zwijany, tabela w `table-responsive` lub karty na telefonie,
- własny motyw: nadpisane zmienne CSS Bootstrapa (`--bs-primary` itp.) w `app/theme.css`,
- dostępność: etykiety `<label>` dla pól, `aria-*` w modalach, sensowne `alt`/`title`.

Bootstrap: CSS importowany w `app/layout.tsx`; JS (modale, toasty, collapse) ładowany po stronie klienta
(`useEffect(() => { import('bootstrap/dist/js/bootstrap.bundle.min.js') }, [])` w komponencie klienckim).

## 6. Testy (część 3, Playwright)

Osobna baza testowa (`DATABASE_PATH=./data/test.db`), czyszczona w `globalSetup`, `workers: 1`.
`webServer` w `playwright.config.ts` uruchamia aplikację. Minimalny zestaw (≥ 5, wszystkie przechodzą):

| # | Typ | Scenariusz |
|---|---|---|
| 1 | E2E | dodanie sprzętu przez formularz → widoczny na liście |
| 2 | E2E | edycja sprzętu → zmieniona nazwa widoczna w szczegółach |
| 3 | E2E | usunięcie sprzętu z potwierdzeniem w modalu → znika z listy |
| 4 | E2E, negatywny | formularz z pustymi polami / złym e-mailem → komunikaty, brak zapisu |
| 5 | E2E | wypożyczenie i zwrot → zmiana odznaki dostępności |
| 6 | E2E, negatywny | wypożyczony sprzęt nie pojawia się do wydania / API zwraca 409 |
| 7 | API, negatywny | `POST /api/sprzet` z niepoprawnymi danymi → 400 i `fields` |
| 8 | API | `GET /api/sprzet/999999` → 404 |
| 9 | API | `termin_zwrotu` wcześniejszy niż `data_wydania` → 400 |
| 10 | E2E | filtrowanie listy po kategorii |

Nazwy testów po polsku, opisowe („nie pozwala wypożyczyć sprzętu, który jest już wypożyczony”).

## 7. Bezpieczeństwo i uruchomienie (część 3)

- `.env` w `.gitignore`, `.env.example` z nazwami zmiennych bez wartości poufnych,
- brak sekretów w historii gita (sprawdzić `git log -p | grep -i -E "password|secret|key"`),
- walidacja serwerowa niezależna od UI; zapytania SQL wyłącznie parametryzowane (`?`),
- `npm audit` – wynik i komentarz w README,
- nagłówki bezpieczeństwa w `next.config` (np. `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`),
- `next build` + `next start` działa.

**Elementy dodatkowe:** logowanie opiekuna (strony zmieniające dane tylko po zalogowaniu),
GitHub Actions uruchamiające testy, Docker z wolumenem na bazę.

## 8. README (wymagana struktura po części 3)

1. Opis projektu 2. Wykorzystane frameworki (tabela: nazwa, wersja, kategoria, rola, użyte elementy)
3. Wymagania 4. Instalacja i uruchomienie + opis zmiennych `.env.example` 5. Uruchomienie testów
6. API (lista endpointów + przykład) 7. Bezpieczeństwo (audyt + zabezpieczenia) 8. Zrzuty ekranu (2–3, w tym telefon)
