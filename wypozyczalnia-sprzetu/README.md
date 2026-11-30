# Wypożyczalnia sprzętu koła naukowego

Projekt zaliczeniowy z przedmiotu **Frameworki programowania** (Informatyka, sem. VII, 2026/2027).

## 1. Opis projektu

Aplikacja dla członków i opiekunów koła naukowego, którzy współdzielą sprzęt (płytki Arduino, mierniki,
kamery itp.). Opiekun prowadzi ewidencję sprzętu, rejestruje wydania i zwroty. Aplikacja pokazuje,
co jest dostępne i kto przekroczył termin zwrotu, oraz blokuje ponowne wydanie wypożyczonego przedmiotu.

**Najważniejsze funkcje:** _(uzupełnić)_

## 2. Wykorzystane frameworki

| Nazwa | Wersja | Kategoria | Rola w projekcie | Wykorzystane elementy |
|---|---|---|---|---|
| Next.js | _(z package.json)_ | A – aplikacja | _(uzupełnić)_ | _(uzupełnić)_ |
| Bootstrap | | B – UI | | |
| Playwright | | C – testy | | |

## 3. Wymagania

- Node.js 20.9+ (zalecany 22, patrz `.nvmrc`)
- npm

## 4. Instalacja i uruchomienie

```bash
npm install
cp .env.example .env
npm run seed      # przykładowe dane (od części 1)
npm run dev       # http://localhost:3000
```

| Zmienna | Opis |
|---|---|
| `DATABASE_PATH` | ścieżka do pliku bazy SQLite (domyślnie `./data/app.db`) |

## 5. Uruchomienie testów

_(część 3)_

## 6. API

_(część 1 – lista endpointów, przykład żądania i odpowiedzi)_

## 7. Bezpieczeństwo

_(część 3 – wynik `npm audit` z komentarzem, zastosowane zabezpieczenia)_

## 8. Zrzuty ekranu

_(część 2 – `docs/screenshots/`)_
