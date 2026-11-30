// Skrypt wypełniający bazę przykładowymi danymi: `npm run seed`.
// UWAGA: najpierw usuwa wszystkie istniejące dane, żeby wynik był zawsze taki sam.

// Next.js wczytuje .env sam, ale ten skrypt uruchamiamy poza Next.js (przez tsx),
// więc DATABASE_PATH wczytujemy ręcznie. Brak pliku .env nie jest błędem – wtedy
// lib/db.ts użyje domyślnej ścieżki ./data/app.db.
// Źródło: https://nodejs.org/api/process.html#processloadenvfilepath
try {
  process.loadEnvFile(".env");
} catch {
  // brak .env – zostajemy przy wartościach domyślnych
}

// Import dynamiczny: lib/db.ts otwiera bazę już przy imporcie, a musi to zrobić
// dopiero PO wczytaniu .env (zwykły import zostałby wykonany przed kodem powyżej).
async function main() {
  const { db } = await import("../lib/db");

  // Daty liczone względem dzisiaj, żeby "przeterminowane" było przeterminowane
  // niezależnie od tego, kiedy uruchomimy seed.
  function dayOffset(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    // Data lokalna w formacie YYYY-MM-DD (toISOString() dałby datę w UTC i mógł przesunąć dzień).
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  const sprzet = [
    { nazwa: "Arduino Uno R3", kategoria: "mikrokontrolery", numer_seryjny: "ARD-UNO-001", stan: "sprawny", opis: "Z kablem USB-B" },
    { nazwa: "Raspberry Pi 4 (4 GB)", kategoria: "mikrokontrolery", numer_seryjny: "RPI4-004", stan: "sprawny", opis: "Karta microSD 32 GB, zasilacz" },
    { nazwa: "ESP32 DevKit", kategoria: "mikrokontrolery", numer_seryjny: "ESP32-010", stan: "uszkodzony", opis: "Nie wykrywa portu USB" },
    { nazwa: "Multimetr Uni-T UT61E", kategoria: "pomiarowe", numer_seryjny: "UT61E-2231", stan: "sprawny", opis: null },
    { nazwa: "Oscyloskop Rigol DS1054Z", kategoria: "pomiarowe", numer_seryjny: "DS1ZA-1234", stan: "w_naprawie", opis: "Wysłany do serwisu – uszkodzony kanał 2" },
    { nazwa: "Kamera Sony ZV-1", kategoria: "foto-wideo", numer_seryjny: "SONY-ZV1-77", stan: "sprawny", opis: "Dwa akumulatory w zestawie" },
    { nazwa: "Statyw Manfrotto", kategoria: "foto-wideo", numer_seryjny: "MAN-290-05", stan: "sprawny", opis: null },
    { nazwa: "Laptop Lenovo ThinkPad T14", kategoria: "komputery", numer_seryjny: "LEN-T14-0042", stan: "sprawny", opis: "Ubuntu 24.04" },
    { nazwa: "Dron DJI Mini 3", kategoria: "inne", numer_seryjny: "DJI-MINI3-01", stan: "sprawny", opis: "Wymaga uprawnień operatora" },
    { nazwa: "Lutownica Pinecil", kategoria: "inne", numer_seryjny: "PINE-V2-003", stan: "sprawny", opis: null },
  ];

  // Wypożyczenia odwołują się do sprzętu po numerze seryjnym (id nadaje baza).
  // Aktywne wypożyczenia tylko dla sprawnego sprzętu – zgodnie z regułami biznesowymi (SPEC §4).
  const wypozyczenia = [
    // aktywne
    { sn: "ARD-UNO-001", osoba: "Anna Nowak", email: "anna.nowak@example.com", data_wydania: dayOffset(-3), termin_zwrotu: dayOffset(4), data_zwrotu: null, uwagi: null },
    { sn: "SONY-ZV1-77", osoba: "Piotr Zieliński", email: "piotr.zielinski@example.com", data_wydania: dayOffset(-1), termin_zwrotu: dayOffset(13), data_zwrotu: null, uwagi: "Nagranie relacji z konferencji" },
    // przeterminowane (brak zwrotu, termin minął)
    { sn: "RPI4-004", osoba: "Jan Kowalski", email: "jan.kowalski@example.com", data_wydania: dayOffset(-20), termin_zwrotu: dayOffset(-6), data_zwrotu: null, uwagi: "Projekt stacji pogodowej" },
    // zwrócone (historia)
    { sn: "UT61E-2231", osoba: "Maria Wiśniewska", email: "maria.w@example.com", data_wydania: dayOffset(-30), termin_zwrotu: dayOffset(-23), data_zwrotu: dayOffset(-24), uwagi: null },
    { sn: "ESP32-010", osoba: "Anna Nowak", email: "anna.nowak@example.com", data_wydania: dayOffset(-15), termin_zwrotu: dayOffset(-8), data_zwrotu: dayOffset(-9), uwagi: "Zwrócony z uszkodzonym portem USB" },
  ];

  const insertSprzet = db.prepare(
    `INSERT INTO sprzet (nazwa, kategoria, numer_seryjny, stan, opis)
     VALUES (@nazwa, @kategoria, @numer_seryjny, @stan, @opis)`
  );
  const insertWypozyczenie = db.prepare(
    `INSERT INTO wypozyczenie (sprzet_id, osoba, email, data_wydania, termin_zwrotu, data_zwrotu, uwagi)
     VALUES (@sprzet_id, @osoba, @email, @data_wydania, @termin_zwrotu, @data_zwrotu, @uwagi)`
  );

  // Całość w jednej transakcji: albo wszystko się zapisze, albo nic (np. przy błędzie w danych).
  // Źródło: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md#transactionfunction---function
  const seed = db.transaction(() => {
    // Kolejność ważna: najpierw wypożyczenia, bo klucz obcy (ON DELETE RESTRICT) blokuje usunięcie sprzętu.
    db.exec("DELETE FROM wypozyczenie; DELETE FROM sprzet;");
    // Reset liczników AUTOINCREMENT, żeby id znów zaczynały się od 1.
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('wypozyczenie', 'sprzet');");

    const idBySn = new Map<string, number | bigint>();
    for (const s of sprzet) {
      const result = insertSprzet.run(s);
      idBySn.set(s.numer_seryjny, result.lastInsertRowid);
    }

    for (const w of wypozyczenia) {
      const { sn, ...rest } = w;
      insertWypozyczenie.run({ ...rest, sprzet_id: idBySn.get(sn) });
    }
  });

  seed();

  console.log(`Seed zakończony: ${sprzet.length} sztuk sprzętu, ${wypozyczenia.length} wypożyczeń.`);
  console.log(`Baza: ${process.env.DATABASE_PATH || "./data/app.db"}`);
}

main().catch((err) => {
  console.error("Błąd seeda:", err);
  process.exit(1);
});
