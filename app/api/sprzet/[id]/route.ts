import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { db, isUniqueError } from "@/lib/db";
import { jsonError, parseId, readJson, zodToFields } from "@/lib/http";
import { sprzetUpdateSchema } from "@/lib/validation";
import { findAktywneWypozyczenie, findSprzet } from "@/lib/sprzet";

// W Next.js 15+ params to Promise i trzeba go await-ować.
// Źródło: https://nextjs.org/docs/app/api-reference/file-conventions/route#parameters
type Context = { params: Promise<{ id: string }> };

const NIE_ZNALEZIONO = "Nie znaleziono sprzętu";

// GET /api/sprzet/{id} – szczegóły + dostepny + aktywne wypożyczenie (lub null).
export async function GET(_request: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (id instanceof NextResponse) return id;

  const sprzet = findSprzet(id);
  if (!sprzet) return jsonError(404, NIE_ZNALEZIONO);

  return NextResponse.json({ ...sprzet, aktywne_wypozyczenie: findAktywneWypozyczenie(id) });
}

// PUT /api/sprzet/{id} – pełna edycja.
export async function PUT(request: Request, { params }: Context) {
  const brakSesji = await requireSession(request);
  if (brakSesji) return brakSesji;

  const id = parseId((await params).id);
  if (id instanceof NextResponse) return id;

  if (!findSprzet(id)) return jsonError(404, NIE_ZNALEZIONO);

  const body = await readJson(request);
  if (body instanceof NextResponse) return body;

  const parsed = sprzetUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne dane", zodToFields(parsed.error));
  }
  const s = parsed.data;

  // Reguła biznesowa (SPEC §4): wypożyczonego sprzętu nie można oznaczyć jako uszkodzony
  // ani w naprawie – najpierw trzeba go przyjąć (zwrot).
  if (s.stan !== "sprawny" && findAktywneWypozyczenie(id)) {
    return jsonError(409, "Sprzęt jest wypożyczony – zmień stan dopiero po zwrocie", {
      stan: "Najpierw zarejestruj zwrot sprzętu",
    });
  }

  try {
    db.prepare("UPDATE sprzet SET nazwa = ?, kategoria = ?, numer_seryjny = ?, stan = ?, opis = ? WHERE id = ?")
      .run(s.nazwa, s.kategoria, s.numer_seryjny, s.stan, s.opis ?? null, id);
  } catch (err) {
    if (isUniqueError(err)) {
      return jsonError(409, "Sprzęt o tym numerze seryjnym już istnieje", {
        numer_seryjny: "Ten numer seryjny jest już zajęty",
      });
    }
    throw err;
  }

  return NextResponse.json(findSprzet(id));
}

// DELETE /api/sprzet/{id} – usunięcie; tylko sprzęt bez historii wypożyczeń.
export async function DELETE(request: Request, { params }: Context) {
  const brakSesji = await requireSession(request);
  if (brakSesji) return brakSesji;

  const id = parseId((await params).id);
  if (id instanceof NextResponse) return id;

  if (!findSprzet(id)) return jsonError(404, NIE_ZNALEZIONO);

  // Baza i tak by to zablokowała (ON DELETE RESTRICT), ale sprawdzamy wcześniej,
  // żeby zwrócić czytelny komunikat zamiast błędu klucza obcego.
  const historia = db.prepare("SELECT 1 FROM wypozyczenie WHERE sprzet_id = ? LIMIT 1").get(id);
  if (historia) {
    return jsonError(409, "Nie można usunąć sprzętu, który ma historię wypożyczeń");
  }

  db.prepare("DELETE FROM sprzet WHERE id = ?").run(id);
  // 204 No Content – sukces bez treści odpowiedzi.
  return new Response(null, { status: 204 });
}
