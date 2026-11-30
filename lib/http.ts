import { NextResponse } from "next/server";
import type { z } from "zod";

// Format błędu z CLAUDE.md: { error: { message, fields? } } – fields tylko przy walidacji.
export function jsonError(status: number, message: string, fields?: Record<string, string>) {
  return NextResponse.json({ error: fields ? { message, fields } : { message } }, { status });
}

// Zwraca liczbę albo gotową odpowiedź 400. Użycie w handlerze:
//   const id = parseId(params.id);
//   if (id instanceof NextResponse) return id;
// Regex zamiast samego Number(), bo Number("") === 0, a Number("1e3") === 1000.
export function parseId(param: string): number | NextResponse {
  if (!/^[1-9][0-9]*$/.test(param)) {
    return jsonError(400, "Niepoprawny identyfikator – oczekiwano dodatniej liczby całkowitej");
  }
  return Number(param);
}

// Zwraca obiekt z body albo gotową odpowiedź 400 (użycie jak w parseId).
// request.json() rzuca wyjątek przy złym lub pustym JSON-ie. Odrzucamy też JSON, który nie jest
// obiektem (np. 5 albo [1]), bo wszystkie nasze schematy opisują obiekty.
export async function readJson(request: Request): Promise<object | NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Niepoprawny JSON w treści żądania");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonError(400, "Treść żądania musi być obiektem JSON");
  }
  return body;
}

// Parametry z URL jako zwykły obiekt do walidacji Zod-em. Puste wartości pomijamy:
// formularz filtrów wysyła np. "?kategoria=&page=1" dla opcji "Wszystkie", a to ma znaczyć
// "bez filtra", a nie błąd 400. Przy powtórzonym parametrze wygrywa ostatnia wartość.
export function readQuery(request: Request): Record<string, string> {
  const query: Record<string, string> = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (value !== "") query[key] = value;
  }
  return query;
}

// Błąd Zod → { pole: komunikat }. Przy kilku błędach jednego pola bierzemy pierwszy,
// bo UI pokazuje pod polem jeden komunikat.
export function zodToFields(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in fields)) {
      fields[key] = issue.message;
    }
  }
  return fields;
}
