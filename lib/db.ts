import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

// Schemat z docs/SPEC.md §2. "IF NOT EXISTS" sprawia, że można go wykonać przy każdym starcie
// aplikacji – przy pierwszym uruchomieniu tworzy tabele, później nic nie zmienia.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS sprzet (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nazwa         TEXT NOT NULL,
  kategoria     TEXT NOT NULL,
  numer_seryjny TEXT NOT NULL UNIQUE,
  stan          TEXT NOT NULL DEFAULT 'sprawny'
                CHECK (stan IN ('sprawny','uszkodzony','w_naprawie')),
  opis          TEXT,
  utworzono     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wypozyczenie (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sprzet_id     INTEGER NOT NULL REFERENCES sprzet(id) ON DELETE RESTRICT,
  osoba         TEXT NOT NULL,
  email         TEXT NOT NULL,
  data_wydania  TEXT NOT NULL,
  termin_zwrotu TEXT NOT NULL,
  data_zwrotu   TEXT,
  uwagi         TEXT
);

-- najwyżej jedno aktywne wypożyczenie na przedmiot (zabezpieczenie na poziomie bazy)
CREATE UNIQUE INDEX IF NOT EXISTS jedno_aktywne
  ON wypozyczenie(sprzet_id) WHERE data_zwrotu IS NULL;
`;

function createConnection(): Database.Database {
  const dbPath = process.env.DATABASE_PATH || "./data/app.db";

  // better-sqlite3 sam utworzy plik bazy, ale nie katalog – bez tego świeży klon repo
  // (bez katalogu data/) kończyłby się błędem "Cannot open database".
  // turbopackIgnore: ścieżka jest znana dopiero w czasie działania (z env), a bez tego komentarza
  // build „na wszelki wypadek” dołączał do wyniku cały projekt (ostrzeżenie Turbopacka przy next build).
  fs.mkdirSync(path.dirname(path.resolve(/*turbopackIgnore: true*/ dbPath)), { recursive: true });

  const db = new Database(dbPath);

  // W SQLite klucze obce są domyślnie WYŁĄCZONE i trzeba je włączać dla każdego połączenia.
  // Bez tego ON DELETE RESTRICT i REFERENCES byłyby ignorowane.
  db.pragma("foreign_keys = ON");

  // WAL: odczyty nie blokują zapisu – zalecane w dokumentacji better-sqlite3.
  // Źródło: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/performance.md
  //
  // SQLITE_BUSY ignorujemy: `next build` otwiera bazę w kilku procesach naraz i przy NOWYM pliku
  // wszystkie próbują przełączyć go na WAL. Przełączenie wymaga wyłącznej blokady, więc SQLite
  // od razu (bez czekania) odmawia pozostałym. Tryb WAL zapisuje się w samym pliku bazy, więc
  // wystarczy, że zrobi to jeden proces – reszta i tak będzie korzystać z WAL.
  // https://www.sqlite.org/wal.html#persistence_of_wal_mode
  try {
    db.pragma("journal_mode = WAL");
  } catch (err) {
    if (!(err instanceof Error && "code" in err && err.code === "SQLITE_BUSY")) throw err;
  }

  db.exec(SCHEMA);
  return db;
}

// Singleton odporny na hot reload.
// W trybie dev Next.js przy każdej zmianie pliku ładuje moduły od nowa, więc zwykła zmienna
// modułu by się "zgubiła" i powstawałoby kolejne połączenie do tego samego pliku.
// Obiekt globalThis przetrwa przeładowanie modułów, dlatego tam trzymamy połączenie.
// Wzorzec za: https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help
const globalForDb = globalThis as unknown as { db?: Database.Database };

export const db = globalForDb.db ?? createConnection();

if (process.env.NODE_ENV !== "production") {
  globalForDb.db = db;
}

// Wzorzec "zawiera" dla LIKE. Znaki % i _ to w LIKE symbole wieloznaczne – bez ucieczki
// wyszukanie "100%" znalazłoby wszystko, co zawiera "100". Używać z: LIKE ? ESCAPE '\'
// Źródło: https://www.sqlite.org/lang_expr.html#the_like_glob_regexp_match_and_extract_operators
export function likeContains(text: string): string {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

// Naruszenie UNIQUE: numer_seryjny w sprzet albo indeks jedno_aktywne w wypozyczenie.
// Łapiemy błąd z bazy, bo to ostatnia linia obrony – działa nawet wtedy, gdy sprawdzenie
// w kodzie coś przeoczy. Kody błędów: https://www.sqlite.org/rescode.html#constraint_unique
export function isUniqueError(err: unknown): boolean {
  return err instanceof Error && "code" in err && err.code === "SQLITE_CONSTRAINT_UNIQUE";
}
