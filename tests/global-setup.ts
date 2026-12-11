import { request, type FullConfig } from "@playwright/test";
import { execSync } from "node:child_process";
import { AUTH_FILE, TEST_DB_PATH, TEST_HASLO, TEST_LOGIN } from "../playwright.config";

// Uruchamiane raz przed wszystkimi testami.
// Źródło: https://playwright.dev/docs/test-global-setup-teardown#option-2-configure-globalsetup-and-globalteardown
//
// Dlaczego nie usuwamy pliku test.db, tylko seedujemy?
// Playwright startuje webServer PRZED globalSetup, więc aplikacja może już mieć bazę otwartą.
// Usunięcie otwartego pliku na Windowsie kończy się błędem (EBUSY), a na Linuksie serwer dalej
// pisałby do usuniętego pliku (i jego -wal), czyli testy widziałyby inną bazę niż seed.
// scripts/seed.ts i tak najpierw kasuje wszystkie wiersze i resetuje liczniki id,
// więc efekt jest ten sam: czysta baza z przewidywalnymi danymi przy każdym przebiegu.
export default async function globalSetup(config: FullConfig) {
  execSync("npm run seed", {
    // Seed wczytuje .env, ale zmienna ustawiona tutaj ma pierwszeństwo (loadEnvFile jej nie nadpisuje).
    env: { ...process.env, DATABASE_PATH: TEST_DB_PATH },
    stdio: "inherit",
  });

  // Logowanie raz, przez API, i zapis ciasteczka sesji do pliku. Testy wczytują go przez
  // use.storageState, więc nie muszą logować się każdy z osobna przez formularz.
  // Źródło: https://playwright.dev/docs/auth#authenticate-with-api-request
  const baseURL = config.projects[0].use.baseURL;
  const context = await request.newContext({ baseURL });
  const res = await context.post("/api/auth/logowanie", { data: { login: TEST_LOGIN, haslo: TEST_HASLO } });
  if (!res.ok()) {
    throw new Error(`Logowanie w global-setup nie powiodło się: ${res.status()} ${await res.text()}`);
  }
  await context.storageState({ path: AUTH_FILE });
  await context.dispose();
}
