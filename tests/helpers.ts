import { expect, type APIRequestContext } from "@playwright/test";

// Pomocniki wspólne dla testów E2E i API.
//
// Każdy test tworzy SWOJE dane przez API (z unikalnym numerem seryjnym), zamiast polegać na
// danych z seeda. Dzięki temu testy są niezależne: kolejność uruchamiania nie ma znaczenia,
// a test, który np. wypożycza sprzęt, nie psuje danych innemu testowi.

// Licznik w obrębie jednego procesu + znacznik czasu → numer niepowtarzalny także między
// kolejnymi uruchomieniami (baza testowa jest czyszczona, ale lepiej nie zakładać tego w teście).
let licznik = 0;

// Np. "T-M3K9XZ-1". Tylko litery, cyfry i myślnik – tak jak wymaga walidacja (SPEC §4).
export function unikalnyNumer(prefix = "T"): string {
  licznik += 1;
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${licznik}`;
}

type NowySprzet = {
  nazwa?: string;
  kategoria?: string;
  numer_seryjny?: string;
  stan?: string;
};

export type UtworzonySprzet = { id: number; nazwa: string; numer_seryjny: string; kategoria: string };

// Dodaje sprzęt przez POST /api/sprzet i zwraca odpowiedź API (z nadanym id).
export async function utworzSprzet(request: APIRequestContext, dane: NowySprzet = {}): Promise<UtworzonySprzet> {
  const numer = dane.numer_seryjny ?? unikalnyNumer();
  const res = await request.post("/api/sprzet", {
    data: {
      nazwa: dane.nazwa ?? `Sprzęt testowy ${numer}`,
      kategoria: dane.kategoria ?? "inne",
      numer_seryjny: numer,
      stan: dane.stan ?? "sprawny",
    },
  });
  // Jeśli przygotowanie danych się nie uda, test ma się wyłożyć tutaj, z czytelnym powodem.
  expect(res.status(), "tworzenie sprzętu testowego").toBe(201);
  return res.json();
}

// Data lokalna YYYY-MM-DD przesunięta o "dni" od dzisiaj (jak dzisiaj()/dodajDni() w lib/etykiety.ts).
export function data(dni = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dni);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// Wydaje sprzęt przez POST /api/wypozyczenia (termin zwrotu za tydzień).
export async function wypozyczPrzezApi(request: APIRequestContext, sprzetId: number) {
  const res = await request.post("/api/wypozyczenia", {
    data: {
      sprzet_id: sprzetId,
      osoba: "Osoba Testowa",
      email: "test@example.com",
      data_wydania: data(0),
      termin_zwrotu: data(7),
    },
  });
  expect(res.status(), "wydanie sprzętu testowego").toBe(201);
  return res.json();
}
