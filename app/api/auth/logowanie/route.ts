import { NextResponse } from "next/server";
import { cookieOptions, createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { verifyPassword } from "@/lib/haslo";
import { jsonError, readJson, zodToFields } from "@/lib/http";
import { loginSchema } from "@/lib/validation";

// POST /api/auth/logowanie  { login, haslo }
// 200 + ciasteczko sesji, 400 walidacja, 401 zły login lub hasło, 500 brak konfiguracji w .env.
export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "Niepoprawne dane", zodToFields(parsed.error));
  }
  const { login, haslo } = parsed.data;

  const adminUser = process.env.ADMIN_USER;
  const adminHash = process.env.ADMIN_PASSWORD_HASH;
  if (!adminUser || !adminHash || !process.env.SESSION_SECRET) {
    return jsonError(500, "Logowanie nie jest skonfigurowane (ADMIN_USER, ADMIN_PASSWORD_HASH, SESSION_SECRET w .env)");
  }

  // Hasło sprawdzamy ZAWSZE, także przy złym loginie – inaczej szybsza odpowiedź zdradzałaby,
  // że login jest błędny. Z tego samego powodu jeden komunikat dla obu przypadków.
  const hasloOk = verifyPassword(haslo, adminHash);
  if (login !== adminUser || !hasloOk) {
    return jsonError(401, "Niepoprawny login lub hasło");
  }

  const response = NextResponse.json({ zalogowany: true, login });
  // Ustawianie ciasteczek w odpowiedzi: https://nextjs.org/docs/app/api-reference/functions/next-response#cookies
  response.cookies.set(SESSION_COOKIE, await createSessionToken(login), {
    ...cookieOptions(request),
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
