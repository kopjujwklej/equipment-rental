import { test, expect } from "@playwright/test";
import { unikalnyNumer } from "../helpers";

// Testy API sprzętu – SPEC.md §6, scenariusze 7 i 8.
// Fixture "request" wysyła żądania HTTP bez przeglądarki, z baseURL z playwright.config.ts.
// Źródło: https://playwright.dev/docs/api-testing

test("POST /api/sprzet z niepoprawnymi danymi zwraca 400 i błędy pól", async ({ request }) => {
  const numer = `${unikalnyNumer("ZLY")}!`; // „!” jest niedozwolony w numerze seryjnym

  const res = await request.post("/api/sprzet", {
    data: { nazwa: "A", kategoria: "lodowki", numer_seryjny: numer },
  });

  expect(res.status()).toBe(400);
  const body = await res.json();
  // Format błędu z CLAUDE.md: { error: { message, fields } }.
  expect(body.error.message).toBe("Niepoprawne dane");
  expect(body.error.fields).toEqual({
    nazwa: "Nazwa musi mieć od 2 do 100 znaków",
    kategoria: "Wybierz kategorię z listy",
    numer_seryjny: "Dozwolone są tylko litery, cyfry i myślnik",
  });

  // Nic nie trafiło do bazy.
  const lista = await request.get("/api/sprzet", { params: { q: numer } });
  expect((await lista.json()).total).toBe(0);
});

test("POST /api/sprzet z niepoprawnym JSON-em zwraca 400", async ({ request }) => {
  const res = await request.post("/api/sprzet", {
    headers: { "Content-Type": "application/json" },
    data: "{ to nie jest json",
  });

  expect(res.status()).toBe(400);
  expect((await res.json()).error.message).toEqual(expect.any(String));
});

test("GET /api/sprzet/999999 zwraca 404", async ({ request }) => {
  const res = await request.get("/api/sprzet/999999");

  expect(res.status()).toBe(404);
  const body = await res.json();
  expect(body.error.message).toEqual(expect.any(String));
  // fields pojawia się tylko przy błędach walidacji.
  expect(body.error.fields).toBeUndefined();
});
