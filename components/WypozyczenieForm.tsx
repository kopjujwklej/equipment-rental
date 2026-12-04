"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";
import { ApiError, createWypozyczenie, type Sprzet, type WypozyczenieCreate } from "@/lib/api-client";
import { dodajDni, dzisiaj } from "@/lib/etykiety";
import { TERMIN_PRZED_WYDANIEM, wypozyczenieCreateSchema } from "@/lib/validation";

// Formularz wydania sprzętu (POST /api/wypozyczenia). Ten sam sposób działania co SprzetForm:
// walidacja schematem Zod z lib/validation.ts przy opuszczeniu pola i przy wysyłce, błędy pod polami
// (klasy is-invalid / invalid-feedback), błędy z API (fields) pokazane przy tych samych polach.
// https://getbootstrap.com/docs/5.3/forms/validation/#server-side

type Pole = "sprzet_id" | "osoba" | "email" | "data_wydania" | "termin_zwrotu" | "uwagi";
type Wartosci = Record<Pole, string>;
type Bledy = Partial<Record<Pole, string>>;

const KOLEJNOSC: Pole[] = ["sprzet_id", "osoba", "email", "data_wydania", "termin_zwrotu", "uwagi"];
const UWAGI_MAX = 500;
// Domyślny czas wypożyczenia wg zadania: termin = dziś + 7 dni.
const DOMYSLNE_DNI = 7;

type Props = {
  // Sprzęt, który można teraz wydać (pobrany z API przez stronę z ?dostepny=true).
  dostepnySprzet: Sprzet[];
  // Z adresu ?sprzetId= – wstępnie wybrany sprzęt (np. po kliknięciu „Wypożycz” w szczegółach).
  sprzetId?: number;
};

// Pola formularza to tekst, a API oczekuje sprzet_id jako liczby. Pusty wybór → Number("") = 0,
// co schemat odrzuca komunikatem „Wybierz sprzęt”.
function toPayload(values: Wartosci): WypozyczenieCreate {
  return { ...values, sprzet_id: Number(values.sprzet_id) };
}

// Sprawdza cały formularz i zwraca komunikaty dla błędnych pól.
function validate(values: Wartosci): Bledy {
  const bledy: Bledy = {};
  const result = wypozyczenieCreateSchema.safeParse(toPayload(values));
  if (!result.success) {
    for (const issue of result.error.issues) {
      const pole = issue.path[0] as Pole;
      if (!bledy[pole]) bledy[pole] = issue.message;
    }
  }
  // Puste pole daty (niewybrana data w kalendarzu) – „podaj datę” jest jaśniejsze niż komunikat o formacie.
  if (values.data_wydania === "") bledy.data_wydania = "Podaj datę wydania";
  if (values.termin_zwrotu === "") bledy.termin_zwrotu = "Podaj termin zwrotu";
  // Regułę „termin >= data wydania” ma też schemat (.refine), ale Zod 4 nie uruchamia refine,
  // gdy inne pole obiektu jest błędne. Sprawdzamy ją więc sami, żeby błąd był widoczny od razu.
  // https://zod.dev/api#refinements
  if (!bledy.data_wydania && !bledy.termin_zwrotu && values.termin_zwrotu < values.data_wydania) {
    bledy.termin_zwrotu = TERMIN_PRZED_WYDANIEM;
  }
  return bledy;
}

export default function WypozyczenieForm({ dostepnySprzet, sprzetId }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const id = useId();

  // ?sprzetId= wybiera sprzęt tylko, jeśli jest na liście dostępnych. Gdy nie jest (wypożyczony,
  // niesprawny, usunięty), pole zostaje puste i pokazujemy wyjaśnienie nad formularzem.
  const wstepnieWybrany = dostepnySprzet.some((s) => s.id === sprzetId);
  const [values, setValues] = useState<Wartosci>(() => {
    const dzis = dzisiaj();
    return {
      sprzet_id: wstepnieWybrany ? String(sprzetId) : "",
      osoba: "",
      email: "",
      data_wydania: dzis,
      termin_zwrotu: dodajDni(dzis, DOMYSLNE_DNI),
      uwagi: "",
    };
  });
  const [errors, setErrors] = useState<Bledy>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Anuluj wraca tam, skąd przyszliśmy: do szczegółów sprzętu albo do listy wypożyczeń.
  const powrot = sprzetId ? `/sprzet/${sprzetId}` : "/wypozyczenia";

  function focusFirstError(bledy: Bledy) {
    const pierwsze = KOLEJNOSC.find((pole) => bledy[pole]);
    if (pierwsze) document.getElementById(`${id}-${pierwsze}`)?.focus();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const pole = event.target.name as Pole;
    const nowe = { ...values, [pole]: event.target.value };
    setValues(nowe);
    // Nowych błędów przy pisaniu nie pokazujemy, ale pola już czerwone sprawdzamy od nowa –
    // WSZYSTKIE, bo zmiana daty wydania może naprawić błąd w polu „Termin zwrotu”.
    const aktualne = validate(nowe);
    setErrors((current) => {
      const next: Bledy = {};
      for (const p of KOLEJNOSC) if (current[p]) next[p] = aktualne[p];
      return next;
    });
  }

  function handleBlur(event: FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const pole = event.target.name as Pole;
    setErrors((current) => ({ ...current, [pole]: validate(values)[pole] }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const bledy = validate(values);
    if (Object.keys(bledy).length > 0) {
      setErrors(bledy);
      focusFirstError(bledy);
      return;
    }

    setSaving(true);
    try {
      // Serwer sam przytnie spacje i zamieni puste uwagi na null (ten sam schemat).
      const nowe = await createWypozyczenie(toPayload(values));
      showToast("Wydano sprzęt");
      // Ze szczegółów sprzętu wracamy do nich (widać zmianę odznaki na „Wypożyczony”),
      // w pozostałych przypadkach na listę wypożyczeń. saving zostaje true do zmiany strony.
      router.push(sprzetId ? `/sprzet/${nowe.sprzet_id}` : "/wypozyczenia");
    } catch (error) {
      const apiError = error as ApiError;
      // 400 – błędy pól; 409 – sprzęt w międzyczasie wypożyczony lub uszkodzony (fields.sprzet_id).
      if (apiError.fields) {
        const bledyApi = apiError.fields as Bledy;
        setErrors(bledyApi);
        focusFirstError(bledyApi);
      }
      // 404 (sprzęt usunięty), 409 i błędy bez fields – komunikat ogólny nad formularzem.
      if (apiError.status === 409 || !apiError.fields) {
        setFormError(apiError.message);
      }
      setSaving(false);
    }
  }

  // Wspólne atrybuty pola – jak w SprzetForm.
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

  const uwagiDlugosc = values.uwagi.length;

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={saving}>
      {sprzetId !== undefined && !wstepnieWybrany && (
        <div className="alert alert-warning" role="status">
          Sprzęt wybrany na poprzedniej stronie nie jest teraz dostępny do wydania. Wybierz inny z listy.
        </div>
      )}
      {formError && (
        <div className="alert alert-danger" role="alert">
          {formError}
        </div>
      )}

      <div className="row g-3">
        <div className="col-12">
          <label htmlFor={`${id}-sprzet_id`} className="form-label">
            Sprzęt
          </label>
          <select {...fieldProps("sprzet_id", "form-select", `${id}-sprzet_id-podpowiedz`)}>
            <option value="">Wybierz…</option>
            {dostepnySprzet.map((s) => (
              // Numer seryjny w nawiasie odróżnia dwa egzemplarze o tej samej nazwie.
              <option key={s.id} value={s.id}>
                {s.nazwa} ({s.numer_seryjny})
              </option>
            ))}
          </select>
          {feedback("sprzet_id")}
          <div id={`${id}-sprzet_id-podpowiedz`} className="form-text">
            Lista zawiera tylko sprzęt sprawny i niewypożyczony.
          </div>
        </div>

        <div className="col-md-6">
          <label htmlFor={`${id}-osoba`} className="form-label">
            Imię i nazwisko
          </label>
          <input type="text" autoComplete="off" {...fieldProps("osoba", "form-control")} />
          {feedback("osoba")}
        </div>

        <div className="col-md-6">
          <label htmlFor={`${id}-email`} className="form-label">
            E-mail
          </label>
          {/* type="email" – na telefonie klawiatura z „@”. Dane wypożyczającego, nie opiekuna,
              więc bez autouzupełniania własnym adresem z przeglądarki. */}
          <input type="email" autoComplete="off" spellCheck={false} {...fieldProps("email", "form-control")} />
          {feedback("email")}
        </div>

        <div className="col-sm-6">
          <label htmlFor={`${id}-data_wydania`} className="form-label">
            Data wydania
          </label>
          {/* <input type="date"> zawsze zwraca wartość w formacie YYYY-MM-DD (niezależnie od tego,
              jak przeglądarka ją wyświetla) – tak jak oczekuje API.
              https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/date#value */}
          <input type="date" {...fieldProps("data_wydania", "form-control")} />
          {feedback("data_wydania")}
        </div>

        <div className="col-sm-6">
          <label htmlFor={`${id}-termin_zwrotu`} className="form-label">
            Termin zwrotu
          </label>
          {/* min tylko podpowiada kalendarzowi (noValidate wyłącza blokadę przeglądarki) –
              regułę i tak sprawdza validate() i serwer. */}
          <input type="date" min={values.data_wydania || undefined} {...fieldProps("termin_zwrotu", "form-control")} />
          {feedback("termin_zwrotu")}
        </div>

        <div className="col-12">
          <label htmlFor={`${id}-uwagi`} className="form-label">
            Uwagi <span className="text-body-secondary fw-normal">(opcjonalnie)</span>
          </label>
          <textarea rows={3} {...fieldProps("uwagi", "form-control", `${id}-uwagi-licznik`)} />
          {feedback("uwagi")}
          <div
            id={`${id}-uwagi-licznik`}
            className={uwagiDlugosc > UWAGI_MAX ? "form-text licznik text-danger text-end" : "form-text licznik text-end"}
          >
            {uwagiDlugosc}/{UWAGI_MAX}
          </div>
        </div>
      </div>

      {/* preventDefault na mousedown: pole nie traci focusu przed kliknięciem. Inaczej walidacja
          przy opuszczeniu pola dokładała komunikat błędu, przyciski zjeżdżały w dół i puszczenie
          myszy trafiało obok – kliknięcie „Wydaj sprzęt” trzeba było powtarzać. Klawiatura bez zmian. */}
      {/* akcje-formularza (app/theme.css): linia nad przyciskami, na telefonie przyciski na całą szerokość. */}
      <div className="akcje-formularza d-flex flex-wrap gap-2 mt-4" onMouseDown={(event) => event.preventDefault()}>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
          {saving ? "Zapisywanie…" : "Wydaj sprzęt"}
        </button>
        <Link href={powrot} className="btn btn-outline-secondary">
          Anuluj
        </Link>
      </div>
    </form>
  );
}
