import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { db, isUniqueError, likeContains } from "@/lib/db";
import { jsonError, readJson, readQuery, zodToFields } from "@/lib/http";
import { sprzetCreateSchema, sprzetQuerySchema } from "@/lib/validation";
import { SELECT_SPRZET, type SprzetRow, findSprzet, toSprzet } from "@/lib/sprzet";

// Route handlers: https://nextjs.org/docs/app/getting-started/route-handlers
// Runtime nie jest ustawiany – domyślny to Node.js, którego wymaga better-sqlite3.

// Biała lista sortowania: klucz = wartość parametru sort, wartość = stały fragment SQL.
// Do zapytania trafia wyłącznie tekst z tej tabeli, nigdy tekst z URL.
// Drugi klucz (id) daje stałą kolejność przy równych nazwach/datach – bez niego ten sam
// rekord mógłby pojawić się na dwóch stronach albo na żadnej.
const ORDER_BY = {
  nazwa: "nazwa COLLATE NOCASE ASC, id ASC",
  "-nazwa": "nazwa COLLATE NOCASE DESC, id DESC",
  utworzono: "utworzono ASC, id ASC",
  "-utworzono": "utworzono DESC, id DESC",
} as const;

// GET /api/sprzet?q=&kategoria=&stan=&dostepny=&sort=&page=&pageSize=
export async function GET(request: Request) {
  const parsed = sprzetQuerySchema.safeParse(readQuery(request));
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne parametry zapytania", zodToFields(parsed.error));
  }
  const { q, kategoria, stan, dostepny, sort, page, pageSize } = parsed.data;

  // WHERE budujemy z warunków dla podanych filtrów. Warunki to stałe teksty z "?",
  // a wartości idą osobno w tablicy params – w tej samej kolejności.
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (q) {
    where.push("(nazwa LIKE ? ESCAPE '\\' OR numer_seryjny LIKE ? ESCAPE '\\')");
    params.push(likeContains(q), likeContains(q));
  }
  if (kategoria) {
    where.push("kategoria = ?");
    params.push(kategoria);
  }
  if (stan) {
    where.push("stan = ?");
    params.push(stan);
  }
  if (dostepny) {
    where.push("dostepny = ?");
    params.push(dostepny === "true" ? 1 : 0);
  }
  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  // SELECT_SPRZET jako podzapytanie, żeby filtrować po wyliczonej kolumnie dostepny
  // tak samo jak po zwykłych kolumnach.
  const from = `FROM (${SELECT_SPRZET}) ${whereSql}`;

  // total = liczba wszystkich pasujących (dla stronicowania), data = tylko bieżąca strona.
  const { total } = db.prepare(`SELECT COUNT(*) AS total ${from}`).get(...params) as { total: number };
  const rows = db
    .prepare(`SELECT * ${from} ORDER BY ${ORDER_BY[sort]} LIMIT ? OFFSET ?`)
    .all(...params, pageSize, (page - 1) * pageSize) as SprzetRow[];

  return NextResponse.json({ data: rows.map(toSprzet), page, pageSize, total });
}

// POST /api/sprzet – dodanie sprzętu.
export async function POST(request: Request) {
  const brakSesji = await requireSession(request);
  if (brakSesji) return brakSesji;

  const body = await readJson(request);
  if (body instanceof NextResponse) return body;

  const parsed = sprzetCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne dane", zodToFields(parsed.error));
  }
  const s = parsed.data;

  let id: number;
  try {
    // Wyłącznie parametry "?" – wartości nie są wklejane do tekstu SQL (ochrona przed SQL injection).
    const result = db
      .prepare("INSERT INTO sprzet (nazwa, kategoria, numer_seryjny, stan, opis) VALUES (?, ?, ?, ?, ?)")
      .run(s.nazwa, s.kategoria, s.numer_seryjny, s.stan, s.opis ?? null);
    id = Number(result.lastInsertRowid);
  } catch (err) {
    if (isUniqueError(err)) {
      return jsonError(409, "Sprzęt o tym numerze seryjnym już istnieje", {
        numer_seryjny: "Ten numer seryjny jest już zajęty",
      });
    }
    throw err;
  }

  // 201 Created + Location wskazujący adres nowego zasobu (konwencja REST).
  return NextResponse.json(findSprzet(id), {
    status: 201,
    headers: { Location: `/api/sprzet/${id}` },
  });
}
