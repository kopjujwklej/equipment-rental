import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import TylkoOpiekun from "@/components/TylkoOpiekun";
import WypozyczeniaLista from "./WypozyczeniaLista";

// Ten sam układ co /sprzet: strona serwerowa (metadata), lista kliencka (filtry z URL).
export const metadata: Metadata = { title: "Wypożyczenia" };

export default function WypozyczeniaPage() {
  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
        <div>
          <p className="etykieta mb-1">Panel opiekuna</p>
          <h1 className="h3 mb-0">Wypożyczenia</h1>
        </div>
        <TylkoOpiekun>
          <Link href="/wypozyczenia/nowe" className="btn btn-primary">
            Wydaj sprzęt
          </Link>
        </TylkoOpiekun>
      </div>
      {/* useSearchParams wymaga <Suspense> przy next build.
          Źródło: https://nextjs.org/docs/app/api-reference/functions/use-search-params#behavior */}
      <Suspense fallback={<LoadingSpinner />}>
        <WypozyczeniaLista />
      </Suspense>
    </div>
  );
}
