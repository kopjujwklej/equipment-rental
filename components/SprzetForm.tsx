"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";
import { ApiError, createSprzet, updateSprzet, type Sprzet } from "@/lib/api-client";
import { KATEGORIA_ETYKIETY, STAN_ETYKIETY } from "@/lib/etykiety";
import { sprzetUpdateSchema } from "@/lib/validation";

// Formularz dodawania (brak props.sprzet → POST) i edycji (jest props.sprzet → PUT) sprzętu.
//
// Walidacja w przeglądarce używa TEGO SAMEGO schematu Zod co serwer (lib/validation.ts),
// więc reguły z SPEC §4 są zapisane w jednym miejscu. Serwer i tak sprawdza wszystko jeszcze raz –
// walidacja w UI tylko szybciej pokazuje błąd. Unikalność numeru seryjnego zna wyłącznie serwer (409).
//
// Wygląd błędów: klasy is-invalid + invalid-feedback Bootstrapa (wariant „server-side”, czyli
// sterowany przez nas, bez dymków przeglądarki). https://getbootstrap.com/docs/5.3/forms/validation/#server-side

type Pole = "nazwa" | "numer_seryjny" | "kategoria" | "stan" | "opis";
type Wartosci = Record<Pole, string>;
type Bledy = Partial<Record<Pole, string>>;

// Kolejność pól na ekranie – do ustawienia focusu na PIERWSZYM błędnym polu.
const KOLEJNOSC: Pole[] = ["nazwa", "numer_seryjny", "kategoria", "stan", "opis"];
const OPIS_MAX = 500;

type Props = {
  sprzet?: Sprzet;
  // Edycja wypożyczonego sprzętu: podpowiedź przy polu „Stan” (regułę i tak pilnuje API – 409).
  wypozyczony?: boolean;
};

export default function SprzetForm({ sprzet, wypozyczony = false }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const id = useId();

  // Wszystkie pola trzymamy jako tekst (tak działają <input> i <select>). Brak opisu (null) → "".
  const [values, setValues] = useState<Wartosci>({
    nazwa: sprzet?.nazwa ?? "",
    numer_seryjny: sprzet?.numer_seryjny ?? "",
    kategoria: sprzet?.kategoria ?? "",
    stan: sprzet?.stan ?? "sprawny",
    opis: sprzet?.opis ?? "",
  });
  const [errors, setErrors] = useState<Bledy>({});
  const [saving, setSaving] = useState(false);
  // Komunikat ogólny nad formularzem (409, brak połączenia, błąd serwera).
  const [formError, setFormError] = useState<string | null>(null);

  // Sprawdza jedno pole jego fragmentem schematu (shape[pole]); zwraca komunikat albo undefined.
  function validateField(pole: Pole, value: string): string | undefined {
    const result = sprzetUpdateSchema.shape[pole].safeParse(value);
    return result.success ? undefined : result.error.issues[0].message;
  }

  function setFieldError(pole: Pole, message: string | undefined) {
    setErrors((current) => ({ ...current, [pole]: message }));
  }

  // Focus na pierwszym błędnym polu – użytkownik klawiatury i czytnika ekranu trafia od razu do błędu.
  // Pole szukamy po id (wywołujemy to tylko w obsłudze zdarzeń, nie w trakcie renderu).
  function focusFirstError(bledy: Bledy) {
    const pierwsze = KOLEJNOSC.find((pole) => bledy[pole]);
    if (pierwsze) document.getElementById(`${id}-${pierwsze}`)?.focus();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const pole = event.target.name as Pole;
    const value = event.target.value;
    setValues((current) => ({ ...current, [pole]: value }));
    // Przy pisaniu NIE pokazujemy nowych błędów (to byłoby „krzyczenie” po pierwszej literze),
    // ale jeśli pole już jest czerwone, sprawdzamy je od razu – komunikat znika po poprawieniu.
    if (errors[pole]) setFieldError(pole, validateField(pole, value));
  }

  // Walidacja przy opuszczeniu pola.
  function handleBlur(event: FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const pole = event.target.name as Pole;
    setFieldError(pole, validateField(pole, event.target.value));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    // 1. Walidacja całego formularza przed wysłaniem – przy błędach nie ma żądania do API.
    const result = sprzetUpdateSchema.safeParse(values);
    if (!result.success) {
      const bledy: Bledy = {};
      for (const issue of result.error.issues) {
        const pole = issue.path[0] as Pole;
        if (!bledy[pole]) bledy[pole] = issue.message;
      }
      setErrors(bledy);
      focusFirstError(bledy);
      return;
    }

    // 2. Zapis. Wysyłamy result.data – dane już po schemacie (przycięte spacje, pusty opis → null,
    // kategoria i stan z typem z listy). Serwer i tak sprawdzi je jeszcze raz.
    setSaving(true);
    try {
      const zapisany = sprzet ? await updateSprzet(sprzet.id, result.data) : await createSprzet(result.data);
      showToast(sprzet ? "Zapisano zmiany" : "Dodano sprzęt");
      // saving zostaje true aż do zmiany strony – nie da się kliknąć „Zapisz” drugi raz.
      router.push(`/sprzet/${zapisany.id}`);
    } catch (error) {
      const apiError = error as ApiError;
      // fields z API (400 – walidacja, 409 – zajęty numer seryjny / stan wypożyczonego sprzętu)
      // pokazujemy pod polami tak samo jak błędy z przeglądarki.
      if (apiError.fields) {
        const bledy = apiError.fields as Bledy;
        setErrors(bledy);
        focusFirstError(bledy);
      }
      // Ogólny komunikat: przy konflikcie (wyjaśnia, co się stało) i gdy nie ma czego pokazać pod polami.
      if (apiError.status === 409 || !apiError.fields) {
        setFormError(apiError.message);
      }
      setSaving(false);
    }
  }

  // Wspólne atrybuty pola: id, nazwa, wartość, klasy i powiązanie z komunikatem błędu.
  // aria-describedby wskazuje komunikat, żeby czytnik ekranu przeczytał go razem z etykietą.
  function fieldProps(pole: Pole, baseClass: string, hintId?: string) {
    const blad = errors[pole];
    const describedBy = [hintId, blad ? `${id}-${pole}-blad` : undefined].filter(Boolean).join(" ");
    return {
      id: `${id}-${pole}`,
      name: pole,
      value: values[pole],
      onChange: handleChange,
      onBlur: handleBlur,
      className: blad ? `${baseClass} is-invalid` : baseClass,
      "aria-invalid": blad ? true : undefined,
      "aria-describedby": describedBy || undefined,
    };
  }

  function feedback(pole: Pole) {
    return errors[pole] ? (
      <div id={`${id}-${pole}-blad`} className="invalid-feedback">
        {errors[pole]}
      </div>
    ) : null;
  }

  const opisDlugosc = values.opis.length;

  return (
    // noValidate wyłącza dymki przeglądarki – komunikaty pokazujemy sami, w jednym stylu.
    <form noValidate onSubmit={handleSubmit} aria-busy={saving}>
      {formError && (
        <div className="alert alert-danger" role="alert">
          {formError}
        </div>
      )}

      <div className="row g-3">
        <div className="col-12">
          <label htmlFor={`${id}-nazwa`} className="form-label">
            Nazwa
          </label>
          <input type="text" autoComplete="off" {...fieldProps("nazwa", "form-control")} />
          {feedback("nazwa")}
        </div>

        <div className="col-md-6">
          <label htmlFor={`${id}-numer_seryjny`} className="form-label">
            Numer seryjny
          </label>
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            {...fieldProps("numer_seryjny", "form-control font-monospace", `${id}-numer_seryjny-podpowiedz`)}
          />
          {feedback("numer_seryjny")}
          <div id={`${id}-numer_seryjny-podpowiedz`} className="form-text">
            3–50 znaków: litery, cyfry i myślnik. Musi być unikalny.
          </div>
        </div>

        <div className="col-md-6">
          <label htmlFor={`${id}-kategoria`} className="form-label">
            Kategoria
          </label>
          <select {...fieldProps("kategoria", "form-select")}>
            {/* Pusta opcja tylko przy dodawaniu – zmusza do świadomego wyboru zamiast domyślnej kategorii. */}
            {!sprzet && <option value="">Wybierz…</option>}
            {Object.entries(KATEGORIA_ETYKIETY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {feedback("kategoria")}
        </div>

        <div className="col-md-6">
          <label htmlFor={`${id}-stan`} className="form-label">
            Stan
          </label>
          <select {...fieldProps("stan", "form-select", wypozyczony ? `${id}-stan-podpowiedz` : undefined)}>
            {Object.entries(STAN_ETYKIETY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {feedback("stan")}
          {wypozyczony && (
            <div id={`${id}-stan-podpowiedz`} className="form-text">
              Sprzęt jest wypożyczony – stan inny niż „Sprawny” ustawisz po zwrocie.
            </div>
          )}
        </div>

        <div className="col-12">
          <label htmlFor={`${id}-opis`} className="form-label">
            Opis <span className="text-body-secondary fw-normal">(opcjonalnie)</span>
          </label>
          <textarea rows={4} {...fieldProps("opis", "form-control", `${id}-opis-licznik`)} />
          {feedback("opis")}
          <div
            id={`${id}-opis-licznik`}
            className={opisDlugosc > OPIS_MAX ? "form-text licznik text-danger text-end" : "form-text licznik text-end"}
          >
            {opisDlugosc}/{OPIS_MAX}
          </div>
        </div>
      </div>

      {/* preventDefault na mousedown: pole nie traci focusu przed kliknięciem. Inaczej walidacja
          przy opuszczeniu pola dokładała komunikat błędu, przyciski zjeżdżały w dół i puszczenie
          myszy trafiało obok – kliknięcie „Zapisz” trzeba było powtarzać. Klawiatura bez zmian. */}
      {/* akcje-formularza (app/theme.css): linia nad przyciskami, na telefonie przyciski na całą szerokość. */}
      <div className="akcje-formularza d-flex flex-wrap gap-2 mt-4" onMouseDown={(event) => event.preventDefault()}>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
          {saving ? "Zapisywanie…" : sprzet ? "Zapisz zmiany" : "Dodaj sprzęt"}
        </button>
        <Link href={sprzet ? `/sprzet/${sprzet.id}` : "/sprzet"} className="btn btn-outline-secondary">
          Anuluj
        </Link>
      </div>
    </form>
  );
}
