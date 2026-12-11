import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError, parseId, readJson, zodToFields } from "@/lib/http";
import { wypozyczeniePatchSchema } from "@/lib/validation";
import { findWypozyczenie } from "@/lib/wypozyczenia";

// W Next.js 15+ params to Promise i trzeba go await-ować.
// Źródło: https://nextjs.org/docs/app/api-reference/file-conventions/route#parameters
type Context = { params: Promise<{ id: string }> };

const NIE_ZNALEZIONO = "Nie znaleziono wypożyczenia";

// GET /api/wypozyczenia/{id}
export async function GET(_request: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (id instanceof NextResponse) return id;

  const wypozyczenie = findWypozyczenie(id);
  if (!wypozyczenie) return jsonError(404, NIE_ZNALEZIONO);

  return NextResponse.json(wypozyczenie);
}

// PATCH /api/wypozyczenia/{id} – częściowa edycja (osoba, email, termin, uwagi)
// i/lub zwrot (data_zwrotu). Pola, których nie wysłano, zostają bez zmian.
export async function PATCH(request: Request, { params }: Context) {
  const brakSesji = await requireSession(request);
  if (brakSesji) return brakSesji;

  const id = parseId((await params).id);
  if (id instanceof NextResponse) return id;

  const body = await readJson(request);
  if (body instanceof NextResponse) return body;

  const parsed = wypozyczeniePatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne dane", zodToFields(parsed.error));
  }
  const zmiany = parsed.data;

  // Odczyt, sprawdzenie reguł i UPDATE w jednej transakcji – dwa równoczesne zwroty
  // tego samego wpisu nie mogą oba przejść sprawdzenia "jeszcze nie zwrócone".
  // Źródło: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md#transactionfunction---function
  const zmien = db.transaction((): NextResponse | null => {
    const obecne = findWypozyczenie(id);
    if (!obecne) return jsonError(404, NIE_ZNALEZIONO);

    if (zmiany.data_zwrotu !== undefined && obecne.data_zwrotu !== null) {
      return jsonError(409, "To wypożyczenie zostało już zwrócone", {
        data_zwrotu: `Zwrot zarejestrowano ${obecne.data_zwrotu}`,
      });
    }

    // Wartości po zmianie: nowe, jeśli przyszły w żądaniu, w przeciwnym razie dotychczasowe.
    // Dopiero teraz można porównać daty z data_wydania, która jest tylko w bazie.
    const osoba = zmiany.osoba ?? obecne.osoba;
    const email = zmiany.email ?? obecne.email;
    const termin_zwrotu = zmiany.termin_zwrotu ?? obecne.termin_zwrotu;
    const data_zwrotu = zmiany.data_zwrotu ?? obecne.data_zwrotu;
    // uwagi: undefined = nie zmieniaj, null = wyczyść – dlatego nie "??".
    const uwagi = zmiany.uwagi === undefined ? obecne.uwagi : zmiany.uwagi;

    const fields: Record<string, string> = {};
    if (termin_zwrotu < obecne.data_wydania) {
      fields.termin_zwrotu = `Termin zwrotu nie może być wcześniejszy niż data wydania (${obecne.data_wydania})`;
    }
    if (data_zwrotu !== null && data_zwrotu < obecne.data_wydania) {
      fields.data_zwrotu = `Data zwrotu nie może być wcześniejsza niż data wydania (${obecne.data_wydania})`;
    }
    if (Object.keys(fields).length > 0) {
      return jsonError(400, "Niepoprawne dane", fields);
    }

    db.prepare("UPDATE wypozyczenie SET osoba = ?, email = ?, termin_zwrotu = ?, data_zwrotu = ?, uwagi = ? WHERE id = ?")
      .run(osoba, email, termin_zwrotu, data_zwrotu, uwagi, id);
    return null;
  });

  const blad = zmien.immediate();
  if (blad) return blad;

  return NextResponse.json(findWypozyczenie(id));
}

// DELETE /api/wypozyczenia/{id} – usunięcie błędnego wpisu.
export async function DELETE(request: Request, { params }: Context) {
  const brakSesji = await requireSession(request);
  if (brakSesji) return brakSesji;

  const id = parseId((await params).id);
  if (id instanceof NextResponse) return id;

  // changes = liczba usuniętych wierszy; 0 znaczy, że takiego wpisu nie było.
  const result = db.prepare("DELETE FROM wypozyczenie WHERE id = ?").run(id);
  if (result.changes === 0) return jsonError(404, NIE_ZNALEZIONO);

  return new Response(null, { status: 204 });
}
