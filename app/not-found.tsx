import type { Metadata } from "next";
import Link from "next/link";

// Strona 404 dla adresów, które nie pasują do żadnej trasy (np. /sprzety), i dla wywołań notFound().
// Renderuje się wewnątrz app/layout.tsx, więc navbar i motyw zostają.
// Źródło: https://nextjs.org/docs/app/api-reference/file-conventions/not-found
export const metadata: Metadata = { title: "Nie znaleziono strony" };

export default function NotFound() {
  return (
    <div className="container py-4">
      <div className="text-center border rounded bg-body py-5 px-3">
        <p className="text-body-secondary small mb-1">Błąd 404</p>
        <h1 className="h4 mb-2">Nie znaleziono strony</h1>
        <p className="text-body-secondary">Adres jest niepoprawny albo strona została usunięta.</p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <Link href="/" className="btn btn-primary">
            Strona główna
          </Link>
          <Link href="/sprzet" className="btn btn-outline-primary">
            Lista sprzętu
          </Link>
        </div>
      </div>
    </div>
  );
}
