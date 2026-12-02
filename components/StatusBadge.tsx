import type { Wypozyczenie } from "@/lib/api-client";

// Odznaka statusu wypożyczenia. Badge: https://getbootstrap.com/docs/5.3/components/badge/
// Klasy text-bg-* ustawiają tło i kontrastowy kolor tekstu naraz.
// Status zawsze ma też tekst – sam kolor nie wystarcza (np. dla osób z daltonizmem).
const WYGLAD: Record<Wypozyczenie["status"], { label: string; className: string }> = {
  aktywne: { label: "Aktywne", className: "text-bg-primary" },
  przeterminowane: { label: "Przeterminowane", className: "text-bg-danger" },
  zwrocone: { label: "Zwrócone", className: "text-bg-secondary" },
};

export default function StatusBadge({ status }: { status: Wypozyczenie["status"] }) {
  const { label, className } = WYGLAD[status];
  return <span className={`badge ${className}`}>{label}</span>;
}
