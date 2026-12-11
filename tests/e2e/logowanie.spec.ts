import { test, expect } from "@playwright/test";
import { TEST_HASLO, TEST_LOGIN } from "../../playwright.config";

// Logowanie i wylogowanie przez interfejs. Start bez sesji (nadpisany storageState).
test.use({ storageState: { cookies: [], origins: [] } });

test("logowanie przez formularz pokazuje akcje opiekuna, wylogowanie je ukrywa", async ({ page }) => {
  await page.goto("/sprzet");
  // Bez sesji: odczyt działa, ale nie ma przycisku dodawania.
  await expect(page.getByRole("heading", { name: "Sprzęt", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Zaloguj" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dodaj sprzęt" })).toHaveCount(0);

  // Wejście na chronioną stronę → logowanie → powrót na nią.
  await page.goto("/sprzet/nowy");
  await expect(page).toHaveURL(/\/logowanie\?next=/);
  await page.getByLabel("Login").fill(TEST_LOGIN);
  await page.getByLabel("Hasło").fill(TEST_HASLO);
  await page.getByRole("button", { name: "Zaloguj się" }).click();

  await expect(page).toHaveURL("/sprzet/nowy");
  await expect(page.getByRole("heading", { name: "Dodaj sprzęt", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Wyloguj" })).toBeVisible();

  // Wylogowanie z formularza wraca na listę, przyciski akcji znikają.
  await page.getByRole("button", { name: "Wyloguj" }).click();
  await expect(page).toHaveURL("/sprzet");
  await expect(page.getByRole("link", { name: "Zaloguj" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dodaj sprzęt" })).toHaveCount(0);
});

test("logowanie złym hasłem pokazuje komunikat i nie loguje", async ({ page }) => {
  await page.goto("/logowanie");
  await page.getByLabel("Login").fill(TEST_LOGIN);
  await page.getByLabel("Hasło").fill("to-nie-jest-haslo");
  await page.getByRole("button", { name: "Zaloguj się" }).click();

  await expect(page.getByRole("alert").filter({ hasText: "Niepoprawny login lub hasło" })).toBeVisible();
  await expect(page).toHaveURL("/logowanie");
  await expect(page.getByLabel("Hasło")).toHaveValue("");
});
