import { NextResponse } from "next/server";
import { cookieOptions, SESSION_COOKIE } from "@/lib/auth";

// POST /api/auth/wylogowanie → 204, ciasteczko sesji usunięte.
// POST, a nie GET: wylogowanie zmienia stan, a link GET mógłby wywołać np. prefetch przeglądarki.
export async function POST(request: Request) {
  const response = new NextResponse(null, { status: 204 });
  // maxAge: 0 każe przeglądarce od razu usunąć ciasteczko. Te same opcje (path itd.) co przy
  // ustawianiu – inaczej przeglądarka potraktowałaby je jako inne ciasteczko.
  response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(request), maxAge: 0 });
  return response;
}
