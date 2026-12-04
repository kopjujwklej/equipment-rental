import { execSync } from "node:child_process";
import { TEST_DB_PATH } from "../playwright.config";

// Uruchamiane raz przed wszystkimi testami.
// Źródło: https://playwright.dev/docs/test-global-setup-teardown#option-2-configure-globalsetup-and-globalteardown
//
// Dlaczego nie usuwamy pliku test.db, tylko seedujemy?
// Playwright startuje webServer PRZED globalSetup, więc aplikacja może już mieć bazę otwartą.
// Usunięcie otwartego pliku na Windowsie kończy się błędem (EBUSY), a na Linuksie serwer dalej
// pisałby do usuniętego pliku (i jego -wal), czyli testy widziałyby inną bazę niż seed.
// scripts/seed.ts i tak najpierw kasuje wszystkie wiersze i resetuje liczniki id,
// więc efekt jest ten sam: czysta baza z przewidywalnymi danymi przy każdym przebiegu.
export default function globalSetup() {
  execSync("npm run seed", {
    // Seed wczytuje .env, ale zmienna ustawiona tutaj ma pierwszeństwo (loadEnvFile jej nie nadpisuje).
    env: { ...process.env, DATABASE_PATH: TEST_DB_PATH },
    stdio: "inherit",
  });
}
