import { test, expect } from "@playwright/test";

// Test dymny konfiguracji: serwer wstał, strona się renderuje, a dane z bazy testowej
// dochodzą przez API (kafelki pulpitu liczą sprzęt z seeda).
// Właściwe testy z SPEC.md §6 dochodzą w zadaniu 3.2.
test("pulpit ładuje się i pokazuje nawigację", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Pulpit", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sprzęt" }).first()).toBeVisible();
});

test("API zwraca sprzęt z bazy testowej", async ({ request }) => {
  // Numer seryjny z scripts/seed.ts – jeśli go nie ma, serwer korzysta z innej bazy niż seed.
  const res = await request.get("/api/sprzet", { params: { q: "ARD-UNO-001" } });

  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.total).toBe(1);
  expect(body.data[0].nazwa).toBe("Arduino Uno R3");
});
