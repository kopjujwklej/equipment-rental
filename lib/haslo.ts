import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Hashowanie hasła opiekuna funkcją scrypt z wbudowanego modułu node:crypto – bez dodatkowej biblioteki.
// scrypt jest celowo wolny i zużywa dużo pamięci, więc zgadywanie hasła z wykradzionego hasha jest drogie
// (w przeciwieństwie do zwykłego SHA-256). Źródło: https://nodejs.org/api/crypto.html#cryptoscryptsyncpassword-salt-keylen-options
//
// Format zapisu (zmienna ADMIN_PASSWORD_HASH): "scrypt:<sól hex>:<hash hex>".
// Moduł nie importuje niczego z Next.js – używają go też scripts/hash-haslo.ts i playwright.config.ts.

const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  // Losowa sól: to samo hasło daje za każdym razem inny hash, więc gotowe tablice hashy nie pomogą.
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [algorytm, saltHex, hashHex] = stored.split(":");
  if (algorytm !== "scrypt" || !saltHex || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  // timingSafeEqual porównuje w stałym czasie – czas odpowiedzi nie zdradza, ile bajtów się zgadza.
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
