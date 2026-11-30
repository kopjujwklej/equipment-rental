import { db } from "./db";
import { SELECT_WYPOZYCZENIE, type Wypozyczenie } from "./wypozyczenia";

// Wspólne zapytania o sprzęt używane przez /api/sprzet i /api/sprzet/[id].
// Trzymamy je w jednym miejscu, żeby definicja "dostępny" była tylko jedna.

export type Sprzet = {
  id: number;
  nazwa: string;
  kategoria: string;
  numer_seryjny: string;
  stan: string;
  opis: string | null;
  utworzono: string;
  dostepny: boolean;
};

// dostepny = sprawny i bez aktywnego wypożyczenia (SPEC §2). Liczymy w SQL, a nie w JS,
// bo inaczej dla listy trzeba by robić osobne zapytanie dla każdego sprzętu.
// SQLite nie ma typu logicznego – wynik warunku to 0 lub 1, zamieniamy go w toSprzet().
export const SELECT_SPRZET = `
  SELECT s.*,
         (s.stan = 'sprawny' AND NOT EXISTS (
            SELECT 1 FROM wypozyczenie w WHERE w.sprzet_id = s.id AND w.data_zwrotu IS NULL
         )) AS dostepny
  FROM sprzet s`;

export type SprzetRow = Omit<Sprzet, "dostepny"> & { dostepny: 0 | 1 };

export function toSprzet(row: SprzetRow): Sprzet {
  return { ...row, dostepny: row.dostepny === 1 };
}

export function findSprzet(id: number): Sprzet | undefined {
  const row = db.prepare(`${SELECT_SPRZET} WHERE s.id = ?`).get(id) as SprzetRow | undefined;
  return row ? toSprzet(row) : undefined;
}

// Aktywne = jeszcze nie zwrócone. Indeks jedno_aktywne gwarantuje, że jest najwyżej jedno.
export function findAktywneWypozyczenie(sprzetId: number): Wypozyczenie | null {
  const row = db.prepare(`${SELECT_WYPOZYCZENIE} WHERE w.sprzet_id = ? AND w.data_zwrotu IS NULL`).get(sprzetId);
  return (row as Wypozyczenie | undefined) ?? null;
}
