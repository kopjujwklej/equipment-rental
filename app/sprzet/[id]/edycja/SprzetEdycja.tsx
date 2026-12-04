"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingSpinner from "@/components/LoadingSpinner";
import SprzetForm from "@/components/SprzetForm";
import { ApiError, getSprzet, type SprzetSzczegoly } from "@/lib/api-client";

// Wynik pobrania razem z kluczem zapytania – ten sam wzorzec co w szczegółach sprzętu:
// gdy klucz wyniku różni się od bieżącego, dane są w trakcie ładowania.
type Wynik = { key: string; sprzet?: SprzetSzczegoly; error?: ApiError };

export default function SprzetEdycja({ id }: { id: string }) {
  const sprzetId = Number(id);
  const poprawneId = Number.isInteger(sprzetId) && sprzetId > 0;

  const [wynik, setWynik] = useState<Wynik | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${id}#${reloadKey}`;

  // Flaga ignore chroni przed nadpisaniem stanu spóźnioną odpowiedzią.
  // Źródło: https://react.dev/learn/synchronizing-with-effects#fetching-data
  useEffect(() => {
    if (!poprawneId) return;
    let ignore = false;
    getSprzet(sprzetId).then(
      (sprzet) => {
        if (!ignore) setWynik({ key: requestKey, sprzet });
      },
      (error: ApiError) => {
        if (!ignore) setWynik({ key: requestKey, error });
      },
    );
    return () => {
      ignore = true;
    };
  }, [poprawneId, sprzetId, requestKey]);

  if (!poprawneId || wynik?.error?.status === 404) {
    return (
      <div className="text-center border rounded bg-body py-5 px-3">
        <h1 className="h4 mb-2">Nie znaleziono sprzętu</h1>
        <p className="text-body-secondary">Sprzęt mógł zostać usunięty albo adres jest niepoprawny.</p>
        <Link href="/sprzet" className="btn btn-outline-primary">
          Wróć do listy sprzętu
        </Link>
      </div>
    );
  }

  if (!wynik || wynik.key !== requestKey) return <LoadingSpinner />;

  if (wynik.error) {
    return <ErrorAlert message={wynik.error.message} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  const s = wynik.sprzet!;

  return (
    <>
      <nav aria-label="Ścieżka nawigacji">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link href="/sprzet">Sprzęt</Link>
          </li>
          <li className="breadcrumb-item text-break">
            <Link href={`/sprzet/${s.id}`}>{s.nazwa}</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Edycja
          </li>
        </ol>
      </nav>

      <p className="etykieta mb-1">Katalog</p>
      <h1 className="h3 mb-3 text-break">Edycja: {s.nazwa}</h1>
      <div className="row">
        <div className="col-lg-8">
          <div className="card karta-formularza">
            <div className="card-body">
              {/* key: po ponownym wczytaniu innego sprzętu formularz startuje od nowa z jego danymi. */}
              <SprzetForm key={s.id} sprzet={s} wypozyczony={s.aktywne_wypozyczenie !== null} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
