import type { ReactNode } from "react";

// Pusta lista: tytuł, opcjonalne wyjaśnienie i opcjonalna akcja (np. link „Dodaj sprzęt”
// albo przycisk „Wyczyść filtry”). Pusty ekran bez podpowiedzi wygląda jak błąd.
// Wygląd (przerywana ramka) – klasa .stan-pusty w app/theme.css, wspólna z 404 i ekranem błędu.
type Props = {
  title: string;
  message?: string;
  action?: ReactNode;
};

export default function EmptyState({ title, message, action }: Props) {
  return (
    <div className="stan-pusty">
      <p className="stan-pusty-tytul">{title}</p>
      {message && <p className="text-body-secondary mb-0">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
