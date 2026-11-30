import { db } from "./db";

// Wspólne zapytania o wypożyczenia: /api/wypozyczenia, /api/wypozyczenia/[id]
// i aktywne wypożyczenie w szczegółach sprzętu. Jedna definicja pola status.

export type Wypozyczenie = {
  id: number;
  sprzet_id: number;
  sprzet_nazwa: string;
  osoba: string;
  email: string;
  data_wydania: string;
  termin_zwrotu: string;
  data_zwrotu: string | null;
  uwagi: string | null;
  status: "aktywne" | "przeterminowane" | "zwrocone";
};

// status wg SPEC §2, liczony w SQL przy każdym odczycie (nie zapisujemy go w bazie,
// bo "przeterminowane" zmienia się samo z upływem czasu).
// date('now', 'localtime') = dzisiejsza data lokalna w formacie YYYY-MM-DD, tak samo jak
// daty w tabeli, więc można je porównać jak napisy. Bez 'localtime' byłaby data w UTC
// i między północą a 1:00/2:00 w Polsce "dzisiaj" wypadałoby o dzień wcześniej.
// Źródło: https://www.sqlite.org/lang_datefunc.html
export const SELECT_WYPOZYCZENIE = `
  SELECT w.*,
         s.nazwa AS sprzet_nazwa,
         CASE
           WHEN w.data_zwrotu IS NOT NULL THEN 'zwrocone'
           WHEN w.termin_zwrotu < date('now', 'localtime') THEN 'przeterminowane'
           ELSE 'aktywne'
         END AS status
  FROM wypozyczenie w
  JOIN sprzet s ON s.id = w.sprzet_id`;

export function findWypozyczenie(id: number): Wypozyczenie | undefined {
  return db.prepare(`${SELECT_WYPOZYCZENIE} WHERE w.id = ?`).get(id) as Wypozyczenie | undefined;
}
