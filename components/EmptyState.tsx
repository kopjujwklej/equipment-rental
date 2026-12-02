import type { ReactNode } from "react";

// Pusta lista: tytuł, opcjonalne wyjaśnienie i opcjonalna akcja (np. link „Dodaj sprzęt”
// albo przycisk „Wyczyść filtry”). Pusty ekran bez podpowiedzi wygląda jak błąd.
type Props = {
  title: string;
  message?: string;
  action?: ReactNode;
};

export default function EmptyState({ title, message, action }: Props) {
  return (
    <div className="text-center border rounded bg-body py-5 px-3">
      <p className="h5 mb-2">{title}</p>
      {message && <p className="text-body-secondary mb-0">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
