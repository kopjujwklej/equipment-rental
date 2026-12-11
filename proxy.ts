import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// Proxy (w Next.js 16 zastępuje middleware.ts) – uruchamia się PRZED stroną lub route handlerem.
// Domyślnie działa w runtime Node.js. Źródło: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md
//
// To pierwsza warstwa ochrony: przekierowuje na logowanie, zanim strona się wyrenderuje.
// Drugą warstwą jest requireSession() w każdym handlerze zmieniającym dane – dokumentacja Next.js
// zaleca, żeby nie polegać wyłącznie na proxy (np. błąd w matcherze mógłby po cichu wyłączyć ochronę).
export async function proxy(request: NextRequest) {
  const login = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (login) return NextResponse.next();

  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    // Odczyt (GET) jest publiczny – blokujemy tylko metody zmieniające dane.
    if (request.method === "GET" || request.method === "HEAD") return NextResponse.next();
    return NextResponse.json({ error: { message: "Zaloguj się, aby zmieniać dane" } }, { status: 401 });
  }

  // Strona z formularzem: przekierowanie na logowanie z adresem powrotu.
  const url = new URL("/logowanie", request.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

// Tylko te ścieżki – reszta aplikacji (listy, szczegóły, pliki statyczne) jest publiczna
// i proxy w ogóle się dla niej nie uruchamia. Wartości muszą być stałe (analiza przy buildzie).
export const config = {
  matcher: [
    "/sprzet/nowy",
    "/sprzet/:id/edycja",
    "/wypozyczenia/nowe",
    "/api/sprzet/:path*",
    "/api/wypozyczenia/:path*",
  ],
};
