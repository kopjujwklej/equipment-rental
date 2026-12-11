import { NextResponse } from "next/server";
import { getSessionLogin } from "@/lib/auth";

// GET /api/auth/sesja → { zalogowany, login } (zawsze 200).
// Interfejs nie może sam odczytać ciasteczka (httpOnly), więc pyta o stan sesji przez API.
export async function GET(request: Request) {
  const login = await getSessionLogin(request);
  return NextResponse.json({ zalogowany: login !== null, login });
}
