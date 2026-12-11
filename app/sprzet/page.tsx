import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import TylkoOpiekun from "@/components/TylkoOpiekun";
import SprzetLista from "./SprzetLista";

// Strona jest komponentem serwerowym (może eksportować metadata), a lista – klienckim,
// bo czyta filtry z URL (useSearchParams) i pobiera dane z API w przeglądarce.
export const metadata: Metadata = { title: "Sprzęt" };

export default function SprzetPage() {
  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
        <div>
          <p className="etykieta mb-1">Katalog</p>
          <h1 className="h3 mb-0">Sprzęt</h1>
        </div>
        <TylkoOpiekun>
          <Link href="/sprzet/nowy" className="btn btn-primary">
            Dodaj sprzęt
          </Link>
        </TylkoOpiekun>
      </div>
      {/* Komponent z useSearchParams musi być w <Suspense>, inaczej next build zgłasza błąd
          (przy budowaniu parametry z URL nie są jeszcze znane). Nagłówek wyżej renderuje się od razu.
          Źródło: https://nextjs.org/docs/app/api-reference/functions/use-search-params#behavior */}
      <Suspense fallback={<LoadingSpinner />}>
        <SprzetLista />
      </Suspense>
    </div>
  );
}
