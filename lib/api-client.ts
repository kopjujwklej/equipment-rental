// Klient API REST dla interfejsu. Strony NIE łączą się z bazą – wszystkie dane idą przez
// fetch do /api/... (wymóg integracji z API, CLAUDE.md).
//
// "import type" jest usuwany przy kompilacji, więc do przeglądarki nie trafia kod z lib/sprzet.ts
// ani lib/db.ts (better-sqlite3 działa tylko w Node.js). Bierzemy z nich wyłącznie typy,
// dzięki czemu kształt danych jest zdefiniowany w jednym miejscu.
import type { z } from "zod";
import type { Sprzet } from "./sprzet";
import type { Wypozyczenie } from "./wypozyczenia";
import type { sprzetCreateSchema, sprzetUpdateSchema, wypozyczenieCreateSchema, wypozyczeniePatchSchema } from "./validation";

export type { Sprzet, Wypozyczenie };

// Szczegóły sprzętu z GET /api/sprzet/{id} – dodatkowo aktywne wypożyczenie (albo null).
export type SprzetSzczegoly = Sprzet & { aktywne_wypozyczenie: Wypozyczenie | null };

// Format listy z CLAUDE.md. <T> = typ elementu listy (Sprzet albo Wypozyczenie).
export type Lista<T> = { data: T[]; page: number; pageSize: number; total: number };

// z.input = to, co wysyłamy (np. stan i opis można pominąć), a nie to, co schemat zwraca po transformacjach.
export type SprzetCreate = z.input<typeof sprzetCreateSchema>;
export type SprzetUpdate = z.input<typeof sprzetUpdateSchema>;
export type WypozyczenieCreate = z.input<typeof wypozyczenieCreateSchema>;
export type WypozyczeniePatch = z.input<typeof wypozyczeniePatchSchema>;

// Parametry list – wszystkie opcjonalne, puste wartości są pomijane w URL.
export type SprzetQuery = {
  q?: string;
  kategoria?: string;
  stan?: string;
  dostepny?: "true" | "false" | "";
  sort?: string;
  page?: number;
  pageSize?: number;
};

export type WypozyczeniaQuery = {
  sprzetId?: number;
  status?: "aktywne" | "przeterminowane" | "zwrocone" | "";
  q?: string;
  page?: number;
  pageSize?: number;
};

// Błąd z API w formacie { error: { message, fields? } }. Osobna klasa (a nie zwykły Error),
// żeby komponent mógł sprawdzić status (np. 404 → „nie znaleziono”, 409 → konflikt)
// i pokazać fields pod polami formularza.
export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

// Wspólna funkcja dla wszystkich żądań: wysyła JSON, zamienia odpowiedź błędu na ApiError.
// <T> mówi TypeScriptowi, jaki typ zwróci dana funkcja – samo fetch nie zna kształtu danych.
async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      // Dane zmieniają się po każdej akcji – nie chcemy wyników z pamięci podręcznej.
      cache: "no-store",
    });
  } catch {
    // fetch rzuca wyjątek tylko przy braku połączenia; status 0 = nie dostaliśmy odpowiedzi.
    throw new ApiError("Brak połączenia z serwerem. Sprawdź połączenie i spróbuj ponownie.", 0);
  }

  // 204 No Content (DELETE) – brak treści, response.json() rzuciłby wyjątek.
  if (response.status === 204) return undefined as T;

  // Odpowiedź może nie być JSON-em (np. strona błędu 500 z serwera) – wtedy data = null.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = data?.error;
    throw new ApiError(
      error?.message ?? `Nieoczekiwany błąd serwera (kod ${response.status})`,
      response.status,
      error?.fields,
    );
  }
  return data as T;
}

// Buduje "?q=...&page=2" z obiektu, pomijając puste i niepodane wartości.
// URLSearchParams sam koduje znaki specjalne (spacje, polskie litery, &).
function toQueryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

// ---------- Sprzęt ----------

export function getSprzetList(query: SprzetQuery = {}) {
  return request<Lista<Sprzet>>(`/api/sprzet${toQueryString(query)}`);
}

export function getSprzet(id: number) {
  return request<SprzetSzczegoly>(`/api/sprzet/${id}`);
}

export function createSprzet(dane: SprzetCreate) {
  return request<Sprzet>("/api/sprzet", "POST", dane);
}

export function updateSprzet(id: number, dane: SprzetUpdate) {
  return request<Sprzet>(`/api/sprzet/${id}`, "PUT", dane);
}

export function deleteSprzet(id: number) {
  return request<void>(`/api/sprzet/${id}`, "DELETE");
}

// ---------- Wypożyczenia ----------

export function getWypozyczenia(query: WypozyczeniaQuery = {}) {
  return request<Lista<Wypozyczenie>>(`/api/wypozyczenia${toQueryString(query)}`);
}

export function getWypozyczenie(id: number) {
  return request<Wypozyczenie>(`/api/wypozyczenia/${id}`);
}

export function createWypozyczenie(dane: WypozyczenieCreate) {
  return request<Wypozyczenie>("/api/wypozyczenia", "POST", dane);
}

export function updateWypozyczenie(id: number, zmiany: WypozyczeniePatch) {
  return request<Wypozyczenie>(`/api/wypozyczenia/${id}`, "PATCH", zmiany);
}

// Zwrot to w API zwykły PATCH z data_zwrotu – osobna funkcja tylko dla czytelności w komponentach.
export function zwrocWypozyczenie(id: number, data_zwrotu: string) {
  return updateWypozyczenie(id, { data_zwrotu });
}

export function deleteWypozyczenie(id: number) {
  return request<void>(`/api/wypozyczenia/${id}`, "DELETE");
}

// ---------- Sesja opiekuna ----------
// Ciasteczko sesji ustawia i usuwa serwer; fetch do tej samej domeny wysyła je automatycznie.

export type Sesja = { zalogowany: boolean; login: string | null };

export function getSesja() {
  return request<Sesja>("/api/auth/sesja");
}

export function zaloguj(login: string, haslo: string) {
  return request<Sesja>("/api/auth/logowanie", "POST", { login, haslo });
}

export function wyloguj() {
  return request<void>("/api/auth/wylogowanie", "POST");
}
