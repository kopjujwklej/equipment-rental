// Czytelne nazwy wartości z bazy (np. "w_naprawie" → „W naprawie”) i drobne pomocniki dat.
// Moduł nie importuje bazy, więc można go używać w komponentach klienckich.
import { KATEGORIE, SORTOWANIE_SPRZETU, STANY } from "./validation";

export type Kategoria = (typeof KATEGORIE)[number];
export type Stan = (typeof STANY)[number];
export type Sortowanie = (typeof SORTOWANIE_SPRZETU)[number];

// Record<Kategoria, string> wymusza etykietę dla KAŻDEJ kategorii – po dodaniu nowej
// kategorii w lib/validation.ts TypeScript zgłosi błąd, dopóki nie dopiszemy jej tutaj.
export const KATEGORIA_ETYKIETY: Record<Kategoria, string> = {
  mikrokontrolery: "Mikrokontrolery",
  pomiarowe: "Pomiarowe",
  "foto-wideo": "Foto i wideo",
  komputery: "Komputery",
  inne: "Inne",
};

export const STAN_ETYKIETY: Record<Stan, string> = {
  sprawny: "Sprawny",
  uszkodzony: "Uszkodzony",
  w_naprawie: "W naprawie",
};

export const SORTOWANIE_ETYKIETY: Record<Sortowanie, string> = {
  nazwa: "Nazwa A–Z",
  "-nazwa": "Nazwa Z–A",
  "-utworzono": "Najnowsze",
  utworzono: "Najstarsze",
};

// Wartość z API to zwykły string – jeśli nie ma jej na liście, pokazujemy ją bez zmian.
export function etykietaKategorii(kategoria: string): string {
  return KATEGORIA_ETYKIETY[kategoria as Kategoria] ?? kategoria;
}

export function etykietaStanu(stan: string): string {
  return STAN_ETYKIETY[stan as Stan] ?? stan;
}

// Data LOKALNA jako YYYY-MM-DD. Nie toISOString() – ono podaje datę w UTC,
// więc w Polsce tuż po północy zwróciłoby jeszcze wczorajszy dzień.
function formatDate(d: Date): string {
  const miesiac = String(d.getMonth() + 1).padStart(2, "0");
  const dzien = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${miesiac}-${dzien}`;
}

export function dzisiaj(): string {
  return formatDate(new Date());
}

// Data przesunięta o "dni" dni, np. dodajDni("2026-12-28", 7) → "2027-01-04".
// new Date(rok, miesiąc, dzień + n) sam przechodzi przez koniec miesiąca i roku.
export function dodajDni(data: string, dni: number): string {
  const [rok, miesiac, dzien] = data.split("-").map(Number);
  return formatDate(new Date(rok, miesiac - 1, dzien + dni));
}

// Ile pełnych dni minęło od terminu do dziś (dla przeterminowanych wypożyczeń).
// Date.UTC liczy bez stref czasowych, więc zmiana czasu letni/zimowy nie daje 0,96 dnia.
export function dniPoTerminie(termin: string): number {
  const [r1, m1, d1] = termin.split("-").map(Number);
  const [r2, m2, d2] = dzisiaj().split("-").map(Number);
  return Math.round((Date.UTC(r2, m2 - 1, d2) - Date.UTC(r1, m1 - 1, d1)) / 86_400_000);
}

// Polska odmiana: 1 dzień, 2 dni, 5 dni.
export function dniTekst(n: number): string {
  return n === 1 ? "1 dzień" : `${n} dni`;
}

// Polska odmiana: 1 pozycja, 2–4 pozycje (ale 12–14 pozycji), 22 pozycje, 5 i 0 pozycji.
// Reguła: końcówka 2–4 poza nastkami → „pozycje”, reszta (poza 1) → „pozycji”.
export function pozycjeTekst(n: number): string {
  if (n === 1) return "1 pozycja";
  const jednosci = n % 10;
  const dziesiatki = n % 100;
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return `${n} pozycje`;
  return `${n} pozycji`;
}
