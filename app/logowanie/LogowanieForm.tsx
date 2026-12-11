"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { useSesja } from "@/components/SessionProvider";
import { useToast } from "@/components/ToastProvider";
import { ApiError, zaloguj } from "@/lib/api-client";
import { loginSchema } from "@/lib/validation";

// Formularz logowania opiekuna. Ten sam schemat Zod co na serwerze (lib/validation.ts),
// błędy pod polami klasami Bootstrapa: https://getbootstrap.com/docs/5.3/forms/validation/#server-side
// Pola są tylko dwa, więc sprawdzamy je przy wysyłce (bez walidacji przy opuszczeniu pola).

type Pole = "login" | "haslo";
type Bledy = Partial<Record<Pole, string>>;

export default function LogowanieForm({ powrot }: { powrot: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const { ustawSesje } = useSesja();
  const id = useId();

  const [values, setValues] = useState({ login: "", haslo: "" });
  const [errors, setErrors] = useState<Bledy>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const result = loginSchema.safeParse(values);
    if (!result.success) {
      const bledy: Bledy = {};
      for (const issue of result.error.issues) {
        const pole = issue.path[0] as Pole;
        if (!bledy[pole]) bledy[pole] = issue.message;
      }
      setErrors(bledy);
      document.getElementById(`${id}-${bledy.login ? "login" : "haslo"}`)?.focus();
      return;
    }
    setErrors({});

    setSaving(true);
    try {
      const sesja = await zaloguj(result.data.login, result.data.haslo);
      ustawSesje(sesja);
      showToast("Zalogowano");
      // replace, nie push: przycisk „Wstecz” nie powinien wracać na formularz logowania.
      router.replace(powrot);
    } catch (error) {
      // 401 – zły login lub hasło (jeden komunikat, serwer celowo nie mówi, które pole jest złe).
      setFormError((error as ApiError).message);
      // Hasło czyścimy, login zostawiamy – zwykle pomyłka jest w haśle.
      setValues((current) => ({ ...current, haslo: "" }));
      document.getElementById(`${id}-haslo`)?.focus();
      setSaving(false);
    }
  }

  function fieldProps(pole: Pole) {
    const blad = errors[pole];
    return {
      id: `${id}-${pole}`,
      name: pole,
      value: values[pole],
      onChange: (event: ChangeEvent<HTMLInputElement>) => setValues((current) => ({ ...current, [pole]: event.target.value })),
      className: blad ? "form-control is-invalid" : "form-control",
      "aria-invalid": blad ? true : undefined,
      "aria-describedby": blad ? `${id}-${pole}-blad` : undefined,
    };
  }

  function feedback(pole: Pole) {
    return errors[pole] ? (
      <div id={`${id}-${pole}-blad`} className="invalid-feedback">
        {errors[pole]}
      </div>
    ) : null;
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={saving}>
      {formError && (
        <div className="alert alert-danger" role="alert">
          {formError}
        </div>
      )}

      <div className="mb-3">
        <label htmlFor={`${id}-login`} className="form-label">
          Login
        </label>
        {/* autoComplete: menedżer haseł przeglądarki rozpozna pola i podpowie dane opiekuna. */}
        <input type="text" autoComplete="username" spellCheck={false} {...fieldProps("login")} />
        {feedback("login")}
      </div>

      <div className="mb-3">
        <label htmlFor={`${id}-haslo`} className="form-label">
          Hasło
        </label>
        <input type="password" autoComplete="current-password" {...fieldProps("haslo")} />
        {feedback("haslo")}
      </div>

      <button type="submit" className="btn btn-primary w-100" disabled={saving}>
        {saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
        {saving ? "Logowanie…" : "Zaloguj się"}
      </button>
    </form>
  );
}
