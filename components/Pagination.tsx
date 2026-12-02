// Stronicowanie Bootstrapa: https://getbootstrap.com/docs/5.3/components/pagination/
// Komponent tylko wyświetla przyciski i zgłasza wybraną stronę przez onPageChange –
// o tym, co dalej (np. zmiana ?page= w URL), decyduje strona, która go używa.
type Props = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

// Numery do pokazania: pierwsza, ostatnia i sąsiedzi bieżącej strony; luki jako "…".
// Przy 20 stronach i bieżącej 7: 1 … 6 7 8 … 20 – lista nie rozpycha się na telefonie.
function pageNumbers(page: number, totalPages: number): (number | "…")[] {
  const result: (number | "…")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) {
      result.push(p);
    } else if (result[result.length - 1] !== "…") {
      result.push("…");
    }
  }
  return result;
}

export default function Pagination({ page, pageSize, total, onPageChange }: Props) {
  const totalPages = Math.ceil(total / pageSize);
  // Jedna strona (lub brak wyników) – przyciski nie miałyby sensu.
  if (totalPages <= 1) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav aria-label="Stronicowanie" className="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <p className="text-body-secondary small mb-0">
        Pozycje {first}–{last} z {total}
      </p>
      <ul className="pagination mb-0">
        <li className={page <= 1 ? "page-item disabled" : "page-item"}>
          <button type="button" className="page-link" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
            Poprzednia
          </button>
        </li>
        {pageNumbers(page, totalPages).map((p, index) =>
          p === "…" ? (
            // Klucz z indeksem, bo "…" może wystąpić dwa razy.
            <li key={`luka-${index}`} className="page-item disabled d-none d-sm-block">
              <span className="page-link">…</span>
            </li>
          ) : (
            // Na telefonie (d-none d-sm-block) zostaje tylko bieżąca strona + Poprzednia/Następna.
            <li key={p} className={p === page ? "page-item active" : "page-item d-none d-sm-block"}>
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(p)}
                // aria-current mówi czytnikowi ekranu, która strona jest bieżąca (sama klasa active jest tylko wizualna).
                aria-current={p === page ? "page" : undefined}
                aria-label={`Strona ${p}`}
              >
                {p}
              </button>
            </li>
          ),
        )}
        <li className={page >= totalPages ? "page-item disabled" : "page-item"}>
          <button type="button" className="page-link" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>
            Następna
          </button>
        </li>
      </ul>
    </nav>
  );
}
