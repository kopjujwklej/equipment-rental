import { jwtVerify, SignJWT } from "jose";
import { jsonError } from "./http";

// Sesja opiekuna: podpisany token JWT w ciasteczku httpOnly.
//
// Dlaczego jose? Daje standardowy JWT (HS256) z datą ważności (exp) i weryfikacją podpisu –
// nie piszemy własnej kryptografii. Nie ma zależności i działa w każdym środowisku JS.
// Źródło: https://github.com/panva/jose/blob/main/docs/jwt/sign/classes/SignJWT.md
//
// Token zawiera tylko login (sub) i datę ważności. Nie jest zaszyfrowany (da się go odczytać),
// ale bez SESSION_SECRET nie da się go podrobić ani zmienić – podpis przestałby się zgadzać.

export const SESSION_COOKIE = "sesja";
// 8 godzin – jeden dzień pracy opiekuna. Ta sama wartość jako maxAge ciasteczka.
export const SESSION_MAX_AGE = 8 * 60 * 60;

// Klucz podpisu z .env. Krótki sekret łatwo odgadnąć, dlatego wymagamy min. 32 znaków.
function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Brak SESSION_SECRET (min. 32 znaki) w .env – logowanie nie jest skonfigurowane");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(login: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(login)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

// Zwraca login z ważnego tokenu albo null (brak, zły podpis, wygasł, brak konfiguracji).
export async function verifySessionToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    // algorithms: przyjmujemy tylko HS256 – token z innym algorytmem (np. "none") jest odrzucany.
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

// Wartość ciasteczka z nagłówka Cookie zwykłego Request (route handlery dostają Request, nie NextRequest).
function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

export async function getSessionLogin(request: Request): Promise<string | null> {
  return verifySessionToken(readCookie(request, SESSION_COOKIE));
}

// Użycie na początku handlera zmieniającego dane:
//   const brakSesji = await requireSession(request);
//   if (brakSesji) return brakSesji;
// To druga linia obrony – pierwszą jest proxy.ts. Gdyby matcher w proxy coś pominął,
// handler i tak nie wpuści żądania bez sesji.
export async function requireSession(request: Request) {
  const login = await getSessionLogin(request);
  return login ? null : jsonError(401, "Zaloguj się, aby zmieniać dane");
}

// Opcje ciasteczka wspólne dla logowania i wylogowania.
// secure tylko przy HTTPS: przeglądarka nie wyśle ciasteczka "secure" przez zwykłe http,
// a lokalnie (dev, testy) aplikacja działa na http://localhost.
export function cookieOptions(request: Request) {
  return {
    httpOnly: true, // JavaScript na stronie nie odczyta tokenu (ochrona przed kradzieżą przez XSS)
    sameSite: "lax" as const, // ciasteczko nie idzie z żądaniami POST z obcych stron (ochrona przed CSRF)
    secure: new URL(request.url).protocol === "https:",
    path: "/",
  };
}
