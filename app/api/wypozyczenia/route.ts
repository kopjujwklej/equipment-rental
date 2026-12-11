import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { db, isUniqueError, likeContains } from "@/lib/db";
import { jsonError, readJson, readQuery, zodToFields } from "@/lib/http";
import { wypozyczenieCreateSchema, wypozyczeniaQuerySchema } from "@/lib/validation";
import { SELECT_WYPOZYCZENIE, type Wypozyczenie, findWypozyczenie } from "@/lib/wypozyczenia";

const JUZ_WYPOZYCZONY = "Sprzęt jest już wypożyczony";

// GET /api/wypozyczenia?sprzetId=&status=&q=&page=&pageSize=
// Ten sam schemat co w GET /api/sprzet: walidacja parametrów, WHERE z "?", COUNT + LIMIT/OFFSET.
export async function GET(request: Request) {
  const parsed = wypozyczeniaQuerySchema.safeParse(readQuery(request));
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne parametry zapytania", zodToFields(parsed.error));
  }
  const { sprzetId, status, q, page, pageSize } = parsed.data;

  const where: string[] = [];
  const params: (string | number)[] = [];
  if (sprzetId) {
    where.push("sprzet_id = ?");
    params.push(sprzetId);
  }
  if (status) {
    // status to kolumna wyliczana w SELECT_WYPOZYCZENIE – dlatego filtrujemy podzapytanie.
    where.push("status = ?");
    params.push(status);
  }
  if (q) {
    where.push("(osoba LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\')");
    params.push(likeContains(q), likeContains(q));
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const from = `FROM (${SELECT_WYPOZYCZENIE}) ${whereSql}`;

  const { total } = db.prepare(`SELECT COUNT(*) AS total ${from}`).get(...params) as { total: number };
  // Najnowsze wydania najpierw; id rozstrzyga kolejność przy tej samej dacie.
  const data = db
    .prepare(`SELECT * ${from} ORDER BY data_wydania DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, (page - 1) * pageSize) as Wypozyczenie[];

  return NextResponse.json({ data, page, pageSize, total });
}

// POST /api/wypozyczenia – wydanie sprzętu.
export async function POST(request: Request) {
  const brakSesji = await requireSession(request);
  if (brakSesji) return brakSesji;

  const body = await readJson(request);
  if (body instanceof NextResponse) return body;

  const parsed = wypozyczenieCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne dane", zodToFields(parsed.error));
  }
  const w = parsed.data;

  // Sprawdzenie reguł i INSERT w jednej transakcji. .immediate() od razu zakłada blokadę
  // zapisu, więc między "sprawdziłem, że wolny" a "zapisałem" nikt inny nie wyda tego sprzętu.
  // Funkcja zwraca albo odpowiedź błędu, albo id nowego wpisu.
  // Źródło: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md#transactionfunction---function
  const wydaj = db.transaction((): NextResponse | number => {
    const sprzet = db.prepare("SELECT stan FROM sprzet WHERE id = ?").get(w.sprzet_id) as
      | { stan: string }
      | undefined;
    if (!sprzet) {
      return jsonError(404, "Nie znaleziono sprzętu");
    }
    if (sprzet.stan !== "sprawny") {
      return jsonError(409, "Nie można wydać sprzętu, który jest uszkodzony lub w naprawie", {
        sprzet_id: "Ten sprzęt jest niesprawny",
      });
    }
    const aktywne = db.prepare("SELECT 1 FROM wypozyczenie WHERE sprzet_id = ? AND data_zwrotu IS NULL").get(w.sprzet_id);
    if (aktywne) {
      return jsonError(409, JUZ_WYPOZYCZONY, { sprzet_id: "Ten sprzęt jest już wypożyczony" });
    }

    const result = db
      .prepare("INSERT INTO wypozyczenie (sprzet_id, osoba, email, data_wydania, termin_zwrotu, uwagi) VALUES (?, ?, ?, ?, ?, ?)")
      .run(w.sprzet_id, w.osoba, w.email, w.data_wydania, w.termin_zwrotu, w.uwagi ?? null);
    return Number(result.lastInsertRowid);
  });

  let wynik: NextResponse | number;
  try {
    wynik = wydaj.immediate();
  } catch (err) {
    // Indeks jedno_aktywne – zabezpieczenie na poziomie bazy, gdyby sprawdzenie wyżej
    // zostało kiedyś ominięte (np. inny proces piszący do bazy bez tej transakcji).
    if (isUniqueError(err)) {
      return jsonError(409, JUZ_WYPOZYCZONY, { sprzet_id: "Ten sprzęt jest już wypożyczony" });
    }
    throw err;
  }
  if (wynik instanceof NextResponse) return wynik;

  return NextResponse.json(findWypozyczenie(wynik), {
    status: 201,
    headers: { Location: `/api/wypozyczenia/${wynik}` },
  });
}
