import type { Wypozyczenie } from "@/lib/api-client";

// Odznaka statusu wypożyczenia – ten sam wygląd co DostepnoscBadge (kropka + tekst,
// klasy .status-* w app/theme.css).
// Status zawsze ma też tekst – sam kolor nie wystarcza (np. dla osób z daltonizmem).
const WYGLAD: Record<Wypozyczenie["status"], { label: string; className: string }> = {
  aktywne: { label: "Aktywne", className: "status-aktywne" },
  przeterminowane: { label: "Przeterminowane", className: "status-blad" },
  zwrocone: { label: "Zwrócone", className: "status-neutralny" },
};

export default function StatusBadge({ status }: { status: Wypozyczenie["status"] }) {
  const { label, className } = WYGLAD[status];
  return <span className={`status ${className}`}>{label}</span>;
}
