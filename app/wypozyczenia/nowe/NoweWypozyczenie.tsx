"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingSpinner from "@/components/LoadingSpinner";
import WypozyczenieForm from "@/components/WypozyczenieForm";
import { getSprzetList, type ApiError, type Sprzet } from "@/lib/api-client";

// API zwraca najwyżej 50 pozycji na stronę (pageSize max 50), a do listy wyboru potrzebny jest
// CAŁY dostępny sprzęt. Pobieramy więc kolejne strony, aż zbierzemy "total" pozycji.
async function pobierzDostepnySprzet(): Promise<Sprzet[]> {
  const wszystkie: Sprzet[] = [];
  for (let page = 1; ; page++) {
    const lista = await getSprzetList({ dostepny: "true", sort: "nazwa", page, pageSize: 50 });
    wszystkie.push(...lista.data);
    // Drugi warunek chroni przed pętlą bez końca, gdyby w międzyczasie ubyło sprzętu.
    if (wszystkie.length >= lista.total || lista.data.length === 0) return wszystkie;
  }
}

type Wynik = { key: number; sprzet?: Sprzet[]; error?: ApiError };

export default function NoweWypozyczenie({ sprzetId }: { sprzetId?: number }) {
  const [wynik, setWynik] = useState<Wynik | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Flaga ignore – jak w pozostałych widokach. https://react.dev/learn/synchronizing-with-effects#fetching-data
  useEffect(() => {
    let ignore = false;
    pobierzDostepnySprzet().then(
      (sprzet) => {
        if (!ignore) setWynik({ key: reloadKey, sprzet });
      },
      (error: ApiError) => {
        if (!ignore) setWynik({ key: reloadKey, error });
      },
    );
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  if (!wynik || wynik.key !== reloadKey) return <LoadingSpinner />;

  if (wynik.error) {
    return <ErrorAlert message={wynik.error.message} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  if (wynik.sprzet!.length === 0) {
    return (
      <EmptyState
        title="Brak dostępnego sprzętu"
        message="Cały sprawny sprzęt jest teraz wypożyczony. Zarejestruj zwrot albo dodaj nowy sprzęt."
        action={
          <Link href="/wypozyczenia" className="btn btn-outline-primary">
            Przejdź do wypożyczeń
          </Link>
        }
      />
    );
  }

  return (
    <div className="card karta-formularza">
      <div className="card-body">
        <WypozyczenieForm dostepnySprzet={wynik.sprzet!} sprzetId={sprzetId} />
      </div>
    </div>
  );
}
