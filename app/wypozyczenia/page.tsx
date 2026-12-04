import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import WypozyczeniaLista from "./WypozyczeniaLista";

// Ten sam układ co /sprzet: strona serwerowa (metadata), lista kliencka (filtry z URL).
export const metadata: Metadata = { title: "Wypożyczenia" };

export default function WypozyczeniaPage() {
  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="h3 mb-0">Wypożyczenia</h1>
        <Link href="/wypozyczenia/nowe" className="btn btn-primary">
          Wydaj sprzęt
        </Link>
      </div>
      {/* useSearchParams wymaga <Suspense> przy next build.
          Źródło: https://nextjs.org/docs/app/api-reference/functions/use-search-params#behavior */}
      <Suspense fallback={<LoadingSpinner />}>
        <WypozyczeniaLista />
      </Suspense>
    </div>
  );
}
