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

// Dzisiejsza data LOKALNA jako YYYY-MM-DD. Nie toISOString() – ono podaje datę w UTC,
// więc w Polsce tuż po północy zwróciłoby jeszcze wczorajszy dzień.
export function dzisiaj(): string {
  const d = new Date();
  const miesiac = String(d.getMonth() + 1).padStart(2, "0");
  const dzien = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${miesiac}-${dzien}`;
}
