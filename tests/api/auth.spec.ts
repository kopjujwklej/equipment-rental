import { test, expect } from "@playwright/test";
import { TEST_HASLO, TEST_LOGIN } from "../../playwright.config";
import { unikalnyNumer, utworzSprzet } from "../helpers";

// Ochrona zmian danych – test negatywny z zadania 3.4 i pozostałe przypadki bez sesji.
// Domyślnie testy mają sesję opiekuna (storageState w playwright.config.ts) – tutaj ją wyłączamy.
// Źródło: https://playwright.dev/docs/auth#testing-multiple-roles-with-pom-fixtures
test.describe("bez sesji opiekuna", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("POST /api/sprzet bez sesji zwraca 401 i niczego nie zapisuje", async ({ request }) => {
    const numer = unikalnyNumer("BEZSESJI");
    const res = await request.post("/api/sprzet", {
      data: { nazwa: "Próba bez logowania", kategoria: "inne", numer_seryjny: numer },
    });

    expect(res.status()).toBe(401);
    expect((await res.json()).error.message).toBe("Zaloguj się, aby zmieniać dane");

    const lista = await request.get("/api/sprzet", { params: { q: numer } });
    expect((await lista.json()).total).toBe(0);
  });

  test("odczyt listy sprzętu jest publiczny", async ({ request }) => {
    const res = await request.get("/api/sprzet");
    expect(res.status()).toBe(200);
  });

  test("podrobione ciasteczko sesji nie daje dostępu", async ({ request }) => {
    const res = await request.delete("/api/sprzet/1", {
      headers: { Cookie: "sesja=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJoYWtlciJ9.zly-podpis" },
    });
    expect(res.status()).toBe(401);
  });

  test("strona dodawania sprzętu przekierowuje na logowanie", async ({ page }) => {
    await page.goto("/sprzet/nowy");

    await expect(page).toHaveURL("/logowanie?next=%2Fsprzet%2Fnowy");
    await expect(page.getByRole("heading", { name: "Logowanie", level: 1 })).toBeVisible();
  });

  test("logowanie złym hasłem zwraca 401", async ({ request }) => {
    const res = await request.post("/api/auth/logowanie", { data: { login: TEST_LOGIN, haslo: "zle-haslo" } });

    expect(res.status()).toBe(401);
    expect((await res.json()).error.message).toBe("Niepoprawny login lub hasło");
    // Nie ma ciasteczka sesji w odpowiedzi.
    expect(res.headers()["set-cookie"]).toBeUndefined();
  });
});

test("z sesją opiekuna można usunąć sprzęt przez API", async ({ request }) => {
  // Kontrola pozytywna: ten sam rodzaj żądania co wyżej przechodzi, gdy jest sesja.
  const sprzet = await utworzSprzet(request);
  const res = await request.delete(`/api/sprzet/${sprzet.id}`);
  expect(res.status()).toBe(204);
});

test("logowanie ustawia ciasteczko httpOnly", async ({ playwright, baseURL }) => {
  // Osobny, czysty kontekst – sprawdzamy samo logowanie, bez sesji z global-setup.
  const context = await playwright.request.newContext({ baseURL });
  const res = await context.post("/api/auth/logowanie", { data: { login: TEST_LOGIN, haslo: TEST_HASLO } });

  expect(res.status()).toBe(200);
  const cookie = res.headers()["set-cookie"];
  expect(cookie).toContain("sesja=");
  expect(cookie.toLowerCase()).toContain("httponly");
  expect(cookie.toLowerCase()).toContain("samesite=lax");
  await context.dispose();
});
