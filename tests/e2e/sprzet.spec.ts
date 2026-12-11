import { test, expect } from "@playwright/test";
import { unikalnyNumer, utworzSprzet } from "../helpers";

// Testy E2E ewidencji sprzętu – SPEC.md §6, scenariusze 1, 2, 3, 4 i 10.
// Lokatory po roli i etykiecie (getByRole / getByLabel), tak jak widzi stronę użytkownik
// i czytnik ekranu. Źródło: https://playwright.dev/docs/locators#quick-guide
//
// Domyślny widok to „Desktop Chrome” (1280×720), więc lista sprzętu jest tabelą.
// Karty na telefon mają wtedy display: none i getByRole ich nie widzi – brak duplikatów.

test("dodanie sprzętu przez formularz – sprzęt widoczny na liście", async ({ page }) => {
  const numer = unikalnyNumer("NOWY");
  const nazwa = `Miernik testowy ${numer}`;

  await page.goto("/sprzet/nowy");
  await page.getByLabel("Nazwa").fill(nazwa);
  await page.getByLabel("Numer seryjny").fill(numer);
  await page.getByLabel("Kategoria").selectOption("pomiarowe");
  await page.getByRole("button", { name: "Dodaj sprzęt" }).click();

  // Po zapisie: toast i przejście do szczegółów nowego sprzętu.
  await expect(page.getByRole("status").filter({ hasText: "Dodano sprzęt" })).toBeVisible();
  await expect(page).toHaveURL(/\/sprzet\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: nazwa })).toBeVisible();

  // Lista: wyszukujemy po numerze seryjnym, żeby nowy sprzęt nie był na innej stronie listy.
  await page.goto(`/sprzet?q=${numer}`);
  await expect(page.getByRole("link", { name: nazwa })).toBeVisible();
});

test("edycja sprzętu – zmieniona nazwa widoczna w szczegółach", async ({ page, request }) => {
  const sprzet = await utworzSprzet(request);
  const nowaNazwa = `Po edycji ${sprzet.numer_seryjny}`;

  await page.goto(`/sprzet/${sprzet.id}/edycja`);
  const nazwa = page.getByLabel("Nazwa");
  // Formularz edycji pobiera dane z API – czekamy, aż pole dostanie obecną nazwę,
  // inaczej fill() mógłby zostać nadpisany przez dane, które przyjdą chwilę później.
  await expect(nazwa).toHaveValue(sprzet.nazwa);
  await nazwa.fill(nowaNazwa);
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();

  await expect(page).toHaveURL(`/sprzet/${sprzet.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(nowaNazwa);
});

test("usunięcie sprzętu z potwierdzeniem w modalu – sprzęt znika z listy", async ({ page, request }) => {
  const sprzet = await utworzSprzet(request);

  await page.goto(`/sprzet/${sprzet.id}`);
  await page.getByRole("button", { name: "Usuń" }).click();

  // Modal Bootstrapa ma aria-labelledby → jego dostępna nazwa to tytuł.
  const modal = page.getByRole("dialog", { name: "Usunąć sprzęt?" });
  await expect(modal).toBeVisible();
  await modal.getByRole("button", { name: "Usuń" }).click();

  // Po zamknięciu modala aplikacja przechodzi na listę.
  await expect(page).toHaveURL("/sprzet");
  await page.goto(`/sprzet?q=${sprzet.numer_seryjny}`);
  // Tytuł pustego stanu (EmptyState) to akapit, nie nagłówek – stąd getByText.
  await expect(page.getByText("Brak wyników", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: sprzet.nazwa })).toHaveCount(0);

  // Usunięcie naprawdę dotarło do bazy, a nie tylko zniknęło z widoku.
  const res = await request.get(`/api/sprzet/${sprzet.id}`);
  expect(res.status()).toBe(404);
});

test("formularz sprzętu z pustymi polami pokazuje komunikaty i niczego nie zapisuje", async ({ page }) => {
  // Zapisujemy każde żądanie POST /api/sprzet – nie powinno być żadnego.
  const zapisy: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().includes("/api/sprzet")) zapisy.push(req.url());
  });

  await page.goto("/sprzet/nowy");
  await page.getByRole("button", { name: "Dodaj sprzęt" }).click();

  await expect(page.getByText("Nazwa musi mieć od 2 do 100 znaków")).toBeVisible();
  await expect(page.getByText("Numer seryjny musi mieć od 3 do 50 znaków")).toBeVisible();
  await expect(page.getByText("Wybierz kategorię z listy")).toBeVisible();
  // Pola są oznaczone jako błędne także dla czytnika ekranu.
  await expect(page.getByLabel("Nazwa")).toHaveAttribute("aria-invalid", "true");
  // Focus wraca na pierwsze błędne pole.
  await expect(page.getByLabel("Nazwa")).toBeFocused();

  await expect(page).toHaveURL("/sprzet/nowy");
  expect(zapisy).toEqual([]);
});

test("filtrowanie listy sprzętu po kategorii", async ({ page, request }) => {
  // Wspólny, unikalny fragment nazwy – wyszukiwarka zawęża listę do sprzętu z tego testu,
  // więc wynik nie zależy od danych z seeda ani z innych testów.
  const znacznik = unikalnyNumer("FILTR");
  const laptop = await utworzSprzet(request, { nazwa: `Laptop ${znacznik}`, kategoria: "komputery" });
  const kamera = await utworzSprzet(request, { nazwa: `Kamera ${znacznik}`, kategoria: "foto-wideo" });

  await page.goto(`/sprzet?q=${znacznik}`);
  await expect(page.getByRole("link", { name: laptop.nazwa })).toBeVisible();
  await expect(page.getByRole("link", { name: kamera.nazwa })).toBeVisible();

  await page.getByLabel("Kategoria").selectOption("komputery");

  // Filtr trafia do adresu (można go odświeżyć lub wysłać komuś) i zawęża listę.
  await expect(page).toHaveURL(/kategoria=komputery/);
  await expect(page.getByRole("link", { name: kamera.nazwa })).toHaveCount(0);
  await expect(page.getByRole("link", { name: laptop.nazwa })).toBeVisible();
  await expect(page.getByText("Wyniki: 1 pozycja")).toBeVisible();
});
