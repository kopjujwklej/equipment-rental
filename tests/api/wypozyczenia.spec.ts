import { test, expect } from "@playwright/test";
import { data, utworzSprzet } from "../helpers";

// Testy API wypożyczeń – SPEC.md §6, scenariusz 9.

test("POST /api/wypozyczenia z terminem zwrotu przed datą wydania zwraca 400", async ({ request }) => {
  const sprzet = await utworzSprzet(request);

  const res = await request.post("/api/wypozyczenia", {
    data: {
      sprzet_id: sprzet.id,
      osoba: "Anna Testowa",
      email: "anna.testowa@example.com",
      data_wydania: data(0),
      termin_zwrotu: data(-1),
    },
  });

  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.error.fields).toEqual({
    termin_zwrotu: "Termin zwrotu nie może być wcześniejszy niż data wydania",
  });

  // Wypożyczenie nie powstało – sprzęt nadal dostępny.
  const szczegoly = await request.get(`/api/sprzet/${sprzet.id}`);
  expect((await szczegoly.json()).dostepny).toBe(true);
});
