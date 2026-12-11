import { defineConfig, devices } from "@playwright/test";
import { hashPassword } from "./lib/haslo";

// Konfiguracja testów Playwright.
// Wzorowane na: https://playwright.dev/docs/test-configuration
// oraz https://playwright.dev/docs/test-webserver

// Osobna baza i osobny port: testy nie mogą psuć danych z `npm run dev` (data/app.db, port 3000)
// i nie mogą przypadkiem połączyć się z serwerem deweloperskim.
export const TEST_DB_PATH = "./data/test.db";
const PORT = 3100;

// Dane logowania opiekuna TYLKO dla testów – serwer testowy dostaje je przez zmienne środowiskowe
// (wygrywają z .env), więc testy nie zależą od prawdziwego hasła i działają też na CI bez .env.
// To nie są sekrety: działają wyłącznie na lokalnym serwerze testowym z bazą data/test.db.
export const TEST_LOGIN = "opiekun-test";
export const TEST_HASLO = "haslo-testowe-123";
const TEST_SESSION_SECRET = "sekret-sesji-tylko-do-testow-playwright-0123456789";
// Plik z ciasteczkiem sesji zapisywany w tests/global-setup.ts (katalog jest w .gitignore).
export const AUTH_FILE = "playwright/.auth/opiekun.json";

export default defineConfig({
  testDir: "./tests",

  // Wszystkie testy korzystają z jednej bazy SQLite, więc uruchamiamy je po kolei (1 worker).
  // Równoległe testy mogłyby sobie nawzajem zmieniać dane (np. wypożyczyć ten sam sprzęt).
  workers: 1,
  fullyParallel: false,

  // Na CI `test.only` zostawione w kodzie przerywa przebieg, a nieudany test ma jedną powtórkę.
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  reporter: [["list"], ["html", { open: "never" }]],

  // Przed testami: wyczyszczenie i zaseedowanie bazy testowej (tests/global-setup.ts).
  globalSetup: "./tests/global-setup.ts",

  use: {
    baseURL: `http://localhost:${PORT}`,
    // Ślad (trace: zrzuty DOM, sieć, konsola) zapisywany tylko dla testów, które nie przeszły.
    // Podgląd: npx playwright show-trace test-results/.../trace.zip
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Każdy test startuje jako zalogowany opiekun (ciasteczko sesji z global-setup).
    // Testy sprawdzające brak sesji nadpisują to przez test.use({ storageState: ... }).
    // Źródło: https://playwright.dev/docs/auth
    storageState: AUTH_FILE,
  },

  // Zgodnie z zadaniem tylko Chromium – wystarcza do zaliczenia, a przebieg jest szybszy.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  webServer: {
    // Build + start: testujemy wersję produkcyjną, taką jak przy oddaniu projektu,
    // a nie serwer deweloperski (który działa inaczej, np. kompiluje strony na żądanie).
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Next.js wczytuje .env, ale NIE nadpisuje zmiennych już ustawionych w procesie,
    // więc ta wartość wygrywa z DATABASE_PATH z pliku .env.
    // Hash liczony przy starcie testów (losowa sól za każdym razem – to nie przeszkadza,
    // bo sprawdzane jest hasło, a nie konkretny hash).
    env: {
      DATABASE_PATH: TEST_DB_PATH,
      ADMIN_USER: TEST_LOGIN,
      ADMIN_PASSWORD_HASH: hashPassword(TEST_HASLO),
      SESSION_SECRET: TEST_SESSION_SECRET,
    },
    // Zawsze własny serwer – ponowne użycie działającego mogłoby oznaczać starą wersję kodu
    // albo serwer podłączony do innej bazy.
    reuseExistingServer: false,
    // Build trwa dłużej niż domyślne 60 s.
    timeout: 300_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
