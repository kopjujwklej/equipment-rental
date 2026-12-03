# CLAUDE.md – Wypożyczalnia sprzętu koła naukowego

Ten plik czyta Claude Code na początku każdej sesji. Pełna specyfikacja: `docs/SPEC.md`.
Kolejne zadania: `docs/PROMPTS.md`.

## Kontekst

Projekt zaliczeniowy z przedmiotu **Frameworki programowania** (Informatyka, sem. VII).
Aplikacja webowa do ewidencji sprzętu koła naukowego oraz rejestrowania wydań i zwrotów.
Projekt jest oceniany w trzech częściach (tagi `czesc-1`, `czesc-2`, `czesc-3`) i na prezentacji,
na której autor musi umieć wyjaśnić **każdy fragment kodu**.

## Stos (wymagany, nie zmieniaj bez pytania)

| Kategoria | Framework | Rola |
|---|---|---|
| A – aplikacja | Next.js (App Router, TypeScript) | strony, routing, route handlers jako API REST |
| B – UI | Bootstrap 5 | siatka, komponenty, responsywność |
| C – testy | Playwright | testy E2E interfejsu i testy API |

Pomocniczo: `better-sqlite3` (baza SQLite), `zod` (walidacja). Nie dodawaj innych bibliotek UI
(bez react-bootstrap, Tailwinda, MUI) ani ORM-ów. Każdą nową zależność najpierw zaproponuj i uzasadnij.

## Zasady pracy

1. **Małe kroki.** Realizuj jedno zadanie z `docs/PROMPTS.md` naraz. Nie wybiegaj do kolejnej części.
2. **Prosty, czytelny kod.** To projekt studencki, który trzeba obronić ustnie. Zero „sprytnych” abstrakcji,
   generyków i warstw, których nie wymaga zadanie. Lepiej trochę powtórzeń niż nieczytelna magia.
3. **Komentarze po polsku** tam, gdzie decyzja nie jest oczywista (dlaczego, nie co).
   Kod skopiowany lub wzorowany na dokumentacji oznacz komentarzem ze źródłem (URL) – wymóg regulaminu.
4. **Po każdym zadaniu** napisz krótkie podsumowanie: jakie pliki zmieniono, co robią,
   jakie decyzje podjęto i dlaczego, oraz 2–3 pytania, które prowadzący mógłby zadać o ten kod (z odpowiedziami).
5. **Weryfikuj przed zgłoszeniem końca:** `npm run lint`, `npx tsc --noEmit`, a od części 3 `npm test`.
   Dla API pokaż przykładowe wywołania `curl` i ich wyniki.
6. **Commity** małe, opisowe, po polsku (np. `feat(api): walidacja wypożyczeń`). Tagów nie twórz – robi to autor.
7. **Bezpieczeństwo:** nigdy nie commituj `.env`, haseł ani kluczy. Pliki bazy (`data/*.db`) są w `.gitignore`.

## Konwencje

- Nazwy domenowe po polsku bez znaków diakrytycznych: `sprzet`, `wypozyczenie`, `termin_zwrotu`.
  Kod techniczny (zmienne pomocnicze, funkcje) może być po angielsku – ważne, żeby był spójny.
- Daty jako tekst ISO `YYYY-MM-DD`.
- Odpowiedź błędu API zawsze w formacie:
  ```json
  { "error": { "message": "Czytelny komunikat", "fields": { "email": "Niepoprawny adres e-mail" } } }
  ```
  (`fields` tylko przy błędach walidacji).
- Lista z API zawsze: `{ "data": [...], "page": 1, "pageSize": 10, "total": 42 }`.
- Walidacja: schematy Zod w `lib/validation.ts`, używane **na serwerze zawsze**; w UI walidacja jest
  dodatkowa (nie zastępuje serwerowej).
- Interfejs pobiera i zmienia dane **wyłącznie przez API REST** (`fetch` do `/api/...`),
  nie przez bezpośredni dostęp do bazy – to wymóg integracji z API.
- Ścieżka bazy z env `DATABASE_PATH` (domyślnie `./data/app.db`); testy używają osobnej bazy.

## Polecenia

```bash
npm run dev        # serwer deweloperski
npm run seed       # przykładowe dane (scripts/seed.ts, uruchamiany przez tsx)
npm run lint       # ESLint (eslint.config.mjs)
npm run typecheck  # tsc --noEmit
npm test           # Playwright (skrypt dodawany w części 3)
npm run build && npm start   # wersja produkcyjna
```

Komendy projektu: `/wyjasnij <plik>`, `/sprawdz <1|2|3>` (`.claude/commands/`).

## Uwaga o wersji Next.js

Projekt startuje na Next.js 16. Sprawdź zainstalowaną wersję (`package.json` / `node_modules/next`)
i korzystaj z jej dokumentacji. W Next.js 15+ `params` w route handlerach i stronach to `Promise` –
trzeba go `await`ować. W Next.js 16 `next lint` nie istnieje (używamy `eslint .`),
a `middleware.ts` zastąpiono plikiem `proxy.ts`.
`better-sqlite3` działa tylko w środowisku Node.js – route handlery z bazą muszą mieć
`export const runtime = 'nodejs'` (lub domyślny runtime Node).

## Praca nad UI / UX

Obecnie projekt nie jest na etapie UI. Gdy w przyszłości zadanie będzie dotyczyć interfejsu
(projekt widoków, komponenty, layout, stylowanie, animacje, landing page, redesign),
użyj zainstalowanych skilli w tej kolejności:

1. **brandkit** – ustal lub wczytaj identyfikację marki (kolory, typografia, ton, logo).
   To źródło prawdy dla pozostałych kroków.
2. **ui-ux-pro-max** – na tej podstawie zaprojektuj design system i layout: komponenty,
   spacing, hierarchia, responsywność, dostępność.
3. **emil:emil-design-eng** – dopracuj interakcje i detale: animacje, przejścia, stany hover/focus,
   mikrointerakcje. W zależności od zadania sięgnij też po pozostałe skille `emil:*`:
   - `emil:animate` – budowa nowej animacji od zera,
   - `emil:choreograph` – kilka elementów animowanych razem (stagger, sekwencje),
   - `emil:gestures` – przeciąganie, swipe, panele wysuwane,
   - `emil:apple-design` – płynny, „fizyczny” ruch i detale w stylu Apple,
   - `emil:mobile-native` – dopracowanie zachowania na telefonie,
   - `emil:animation-performance` – animacje, które gubią klatki,
   - `emil:fix-layout-shift` – przeskakująca treść przy ładowaniu (CLS),
   - `emil:break-ui` – test komponentu na skrajnych danych,
   - `emil:find-animation-opportunities` – gdzie warto dodać ruch (tylko propozycje),
   - `emil:improve-animations` – audyt i plan poprawek istniejących animacji,
   - `emil:remove-animations` – usuwanie zbędnego ruchu,
   - `emil:animation-vocabulary` – nazwa efektu na podstawie opisu.

Skąd są skille: brandkit, ui-ux-pro-max i pozostałe skille projektu leżą w `.claude/skills/` (w gicie),
a pluginy `emil:*`, `frontend-design` i `playwright` instalują się z `.claude/settings.json`
(`enabledPlugins`) po zaufaniu folderowi.

Zasady:
- Nie używaj tych skilli przy zadaniach niezwiązanych z UI (backend, logika, baza danych, testy).
- Przy pierwszym zadaniu UI napisz krótko, co wziąłeś z każdego skilla, zanim zaczniesz pisać kod.
- Jeśli któregoś skilla nie widzisz, powiedz to od razu, zamiast go pominąć.
