import { test, expect } from "@playwright/test";
import { data, utworzSprzet, wypozyczPrzezApi } from "../helpers";

// Testy E2E wypożyczeń – SPEC.md §6, scenariusze 4 (zły e-mail), 5 i 6.

test("wypożyczenie i zwrot zmieniają odznakę dostępności", async ({ page, request }) => {
  const sprzet = await utworzSprzet(request);
  // exact: true – bez tego „Dostępny” pasowałoby też np. do „Niedostępny”.
  const dostepny = page.getByText("Dostępny", { exact: true });
  const wypozyczony = page.getByText("Wypożyczony", { exact: true });

  await page.goto(`/sprzet/${sprzet.id}`);
  await expect(dostepny).toBeVisible();

  // Wydanie: przycisk „Wypożycz” prowadzi do formularza z wybranym już sprzętem.
  // exact: true, bo w nawigacji jest też link „Wypożyczenia”.
  await page.getByRole("link", { name: "Wypożycz", exact: true }).click();
  await expect(page).toHaveURL(`/wypozyczenia/nowe?sprzetId=${sprzet.id}`);
  await expect(page.getByLabel("Sprzęt", { exact: true })).toHaveValue(String(sprzet.id));
  await page.getByLabel("Imię i nazwisko").fill("Jan Testowy");
  await page.getByLabel("E-mail").fill("jan.testowy@example.com");
  await page.getByRole("button", { name: "Wydaj sprzęt" }).click();

  // Powrót do szczegółów: sprzęt jest wypożyczony i widać aktywne wypożyczenie.
  await expect(page).toHaveURL(`/sprzet/${sprzet.id}`);
  await expect(wypozyczony).toBeVisible();
  await expect(page.getByRole("heading", { name: "Aktywne wypożyczenie" })).toBeVisible();

  // Zwrot z potwierdzeniem w modalu.
  await page.getByRole("button", { name: "Zwróć" }).click();
  const modal = page.getByRole("dialog", { name: "Zarejestrować zwrot?" });
  await modal.getByRole("button", { name: "Zwróć" }).click();

  await expect(dostepny).toBeVisible();
  await expect(wypozyczony).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Aktywne wypożyczenie" })).toHaveCount(0);
});

test("nie pozwala wypożyczyć sprzętu, który jest już wypożyczony", async ({ page, request }) => {
  const sprzet = await utworzSprzet(request);
  await wypozyczPrzezApi(request, sprzet.id);

  // UI: wypożyczonego sprzętu nie ma na liście do wydania...
  await page.goto("/wypozyczenia/nowe");
  const select = page.getByLabel("Sprzęt", { exact: true });
  await expect(select).toBeVisible();
  await expect(select.locator("option", { hasText: sprzet.numer_seryjny })).toHaveCount(0);

  // ...a próba wejścia z ?sprzetId= kończy się ostrzeżeniem i pustym wyborem.
  await page.goto(`/wypozyczenia/nowe?sprzetId=${sprzet.id}`);
  await expect(page.getByText("nie jest teraz dostępny do wydania")).toBeVisible();
  await expect(page.getByLabel("Sprzęt", { exact: true })).toHaveValue("");

  // API: ominięcie interfejsu (np. drugie okno albo curl) też jest zablokowane – 409.
  const res = await request.post("/api/wypozyczenia", {
    data: {
      sprzet_id: sprzet.id,
      osoba: "Druga Osoba",
      email: "druga@example.com",
      data_wydania: data(0),
      termin_zwrotu: data(7),
    },
  });
  expect(res.status()).toBe(409);
  const body = await res.json();
  expect(body.error.message).toBe("Sprzęt jest już wypożyczony");
});

test("formularz wydania ze złym e-mailem pokazuje komunikat i niczego nie zapisuje", async ({ page, request }) => {
  const sprzet = await utworzSprzet(request);
  const zapisy: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().includes("/api/wypozyczenia")) zapisy.push(req.url());
  });

  await page.goto(`/wypozyczenia/nowe?sprzetId=${sprzet.id}`);
  await expect(page.getByLabel("Sprzęt", { exact: true })).toHaveValue(String(sprzet.id));
  await page.getByLabel("Imię i nazwisko").fill("Jan Testowy");
  await page.getByLabel("E-mail").fill("to-nie-jest-email");
  await page.getByRole("button", { name: "Wydaj sprzęt" }).click();

  await expect(page.getByText("Niepoprawny adres e-mail")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveAttribute("aria-invalid", "true");
  expect(zapisy).toEqual([]);

  // Sprzęt nadal dostępny – nic nie zostało wydane.
  const res = await request.get(`/api/sprzet/${sprzet.id}`);
  expect((await res.json()).dostepny).toBe(true);
});
