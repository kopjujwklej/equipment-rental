import { z } from "zod";

// Reguły walidacji z docs/SPEC.md §4. Używane w route handlerach zawsze – walidacja w UI
// jest tylko dodatkiem. Dokumentacja Zod 4: https://zod.dev/api

export const KATEGORIE = ["mikrokontrolery", "pomiarowe", "foto-wideo", "komputery", "inne"] as const;
export const STANY = ["sprawny", "uszkodzony", "w_naprawie"] as const;

const WYMAGANE = { error: "To pole jest wymagane" };

// Pusty napis zamieniamy na null, żeby w bazie "brak opisu" był zawsze zapisany tak samo.
const tekstOpcjonalny = z
  .string()
  .trim()
  .max(500, "Maksymalnie 500 znaków")
  .nullable()
  .transform((v) => (v === "" ? null : v))
  .optional();

// z.iso.date() sprawdza format YYYY-MM-DD i poprawność kalendarzową (odrzuca np. 2026-02-30).
// Źródło: https://zod.dev/api#iso-dates
const data = z.iso.date({ error: "Niepoprawna data (format RRRR-MM-DD)" });

// ---------- Sprzęt ----------

// PUT to pełna edycja, więc wszystkie pola (poza opisem) są wymagane.
// Unikalność numeru seryjnego (409) sprawdza endpoint – Zod nie ma dostępu do bazy.
export const sprzetUpdateSchema = z.object({
  nazwa: z.string(WYMAGANE).trim().min(2, "Nazwa musi mieć od 2 do 100 znaków").max(100, "Nazwa musi mieć od 2 do 100 znaków"),
  kategoria: z.enum(KATEGORIE, { error: "Wybierz kategorię z listy" }),
  numer_seryjny: z
    .string(WYMAGANE)
    .trim()
    .min(3, "Numer seryjny musi mieć od 3 do 50 znaków")
    .max(50, "Numer seryjny musi mieć od 3 do 50 znaków")
    .regex(/^[A-Za-z0-9-]+$/, "Dozwolone są tylko litery, cyfry i myślnik"),
  stan: z.enum(STANY, { error: "Wybierz stan z listy" }),
  opis: tekstOpcjonalny,
});

// POST: to samo, ale stan można pominąć – nowy sprzęt jest sprawny (jak DEFAULT w bazie).
export const sprzetCreateSchema = sprzetUpdateSchema.extend({
  stan: z.enum(STANY, { error: "Wybierz stan z listy" }).default("sprawny"),
});

// ---------- Wypożyczenie ----------

const osoba = z.string(WYMAGANE).trim().min(2, "Imię i nazwisko musi mieć od 2 do 100 znaków").max(100, "Imię i nazwisko musi mieć od 2 do 100 znaków");
const email = z.string(WYMAGANE).trim().pipe(z.email("Niepoprawny adres e-mail"));

// Eksport, bo formularz w UI sprawdza tę regułę także sam (patrz WypozyczenieForm).
export const TERMIN_PRZED_WYDANIEM = "Termin zwrotu nie może być wcześniejszy niż data wydania";

export const wypozyczenieCreateSchema = z
  .object({
    sprzet_id: z.number(WYMAGANE).int().positive("Wybierz sprzęt"),
    osoba,
    email,
    data_wydania: data,
    termin_zwrotu: data,
    uwagi: tekstOpcjonalny,
  })
  // Daty YYYY-MM-DD można porównywać jak napisy – kolejność alfabetyczna = chronologiczna.
  .refine((w) => w.termin_zwrotu >= w.data_wydania, {
    path: ["termin_zwrotu"],
    error: TERMIN_PRZED_WYDANIEM,
  });

// ---------- Logowanie opiekuna ----------

// Hasła nie przycinamy (trim) – spacja może być jego częścią. Limit długości chroni przed
// wysłaniem ogromnego tekstu do kosztownej funkcji scrypt.
export const loginSchema = z.object({
  login: z.string(WYMAGANE).trim().min(1, "Podaj login").max(100, "Login może mieć najwyżej 100 znaków"),
  haslo: z.string(WYMAGANE).min(1, "Podaj hasło").max(200, "Hasło może mieć najwyżej 200 znaków"),
});

// ---------- Parametry list (query string) ----------

// Parametry z URL są zawsze tekstem, więc liczby zamieniamy przez z.coerce.number().
// Brak parametru → wartość z .default(). Źródło: https://zod.dev/api#coercion
const page = z.coerce
  .number({ error: "Numer strony musi być liczbą" })
  .int("Numer strony musi być liczbą całkowitą")
  .min(1, "Numer strony musi być co najmniej 1")
  .default(1);
const pageSize = z.coerce
  .number({ error: "Rozmiar strony musi być liczbą" })
  .int("Rozmiar strony musi być liczbą całkowitą")
  .min(1, "Rozmiar strony musi być od 1 do 50")
  .max(50, "Rozmiar strony musi być od 1 do 50")
  .default(10);
const q = z.string().trim().max(100, "Fraza może mieć najwyżej 100 znaków").optional();

export const SORTOWANIE_SPRZETU = ["nazwa", "-nazwa", "utworzono", "-utworzono"] as const;

export const sprzetQuerySchema = z.object({
  q,
  kategoria: z.enum(KATEGORIE, { error: "Nieznana kategoria" }).optional(),
  stan: z.enum(STANY, { error: "Nieznany stan" }).optional(),
  // Nie z.coerce.boolean() – ono zamienia KAŻDY niepusty tekst na true, także "false".
  dostepny: z.enum(["true", "false"], { error: "Dozwolone wartości: true, false" }).optional(),
  // Biała lista – endpoint wybiera fragment ORDER BY po tej nazwie, a nie wkleja jej do SQL.
  sort: z.enum(SORTOWANIE_SPRZETU, { error: `Dozwolone sortowanie: ${SORTOWANIE_SPRZETU.join(", ")}` }).default("nazwa"),
  page,
  pageSize,
});

export const wypozyczeniaQuerySchema = z.object({
  sprzetId: z.coerce
    .number({ error: "Identyfikator sprzętu musi być liczbą" })
    .int("Identyfikator sprzętu musi być liczbą całkowitą")
    .positive("Identyfikator sprzętu musi być dodatni")
    .optional(),
  status: z.enum(["aktywne", "przeterminowane", "zwrocone"], { error: "Dozwolone statusy: aktywne, przeterminowane, zwrocone" }).optional(),
  q,
  page,
  pageSize,
});

// PATCH: wszystko opcjonalne; zwrot = wysłanie data_zwrotu. sprzet_id i data_wydania
// nie są edytowalne. Porównanie dat z data_wydania robi endpoint, bo ta data jest w bazie.
export const wypozyczeniePatchSchema = z.object({
  osoba: osoba.optional(),
  email: email.optional(),
  termin_zwrotu: data.optional(),
  data_zwrotu: data.optional(),
  uwagi: tekstOpcjonalny,
});
