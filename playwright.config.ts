import { defineConfig, devices } from "@playwright/test";

// Konfiguracja testów Playwright.
// Wzorowane na: https://playwright.dev/docs/test-configuration
// oraz https://playwright.dev/docs/test-webserver

// Osobna baza i osobny port: testy nie mogą psuć danych z `npm run dev` (data/app.db, port 3000)
// i nie mogą przypadkiem połączyć się z serwerem deweloperskim.
export const TEST_DB_PATH = "./data/test.db";
const PORT = 3100;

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
    env: { DATABASE_PATH: TEST_DB_PATH },
    // Zawsze własny serwer – ponowne użycie działającego mogłoby oznaczać starą wersję kodu
    // albo serwer podłączony do innej bazy.
    reuseExistingServer: false,
    // Build trwa dłużej niż domyślne 60 s.
    timeout: 300_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
