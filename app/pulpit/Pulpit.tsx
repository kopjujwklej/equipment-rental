"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getSprzetList, getWypozyczenia, type Lista, type Wypozyczenie } from "@/lib/api-client";
import { dniPoTerminie, dniTekst } from "@/lib/etykiety";

// Ile przeterminowanych pokazujemy na pulpicie – resztę widać na liście wypożyczeń.
const PRZETERMINOWANE_LIMIT = 10;

type Dane = {
  sprzet: number;
  dostepne: number;
  aktywne: number;
  przeterminowane: Lista<Wypozyczenie>;
};

// Wynik pobierania: dane albo komunikat błędu. reloadKey jak na innych stronach –
// zmiana klucza = trwa ładowanie.
type Wynik = { key: number; dane?: Dane; error?: string };

export default function Pulpit() {
  const [wynik, setWynik] = useState<Wynik | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const loading = wynik?.key !== reloadKey;

  // Liczby bierzemy z pola "total" zwykłych list API – pageSize: 1, bo potrzebny jest tylko licznik,
  // a nie same rekordy. Dzięki temu nie trzeba było dopisywać osobnego endpointu ze statystykami.
  // Cztery żądania idą równolegle (Promise.all), a flaga ignore chroni przed nieaktualną odpowiedzią.
  // Źródło: https://react.dev/learn/synchronizing-with-effects#fetching-data
  useEffect(() => {
    let ignore = false;
    Promise.all([
      getSprzetList({ pageSize: 1 }),
      getSprzetList({ dostepny: "true", pageSize: 1 }),
      getWypozyczenia({ status: "aktywne", pageSize: 1 }),
      getWypozyczenia({ status: "przeterminowane", pageSize: PRZETERMINOWANE_LIMIT }),
    ]).then(
      ([sprzet, dostepne, aktywne, przeterminowane]) => {
        if (ignore) return;
        setWynik({
          key: reloadKey,
          dane: { sprzet: sprzet.total, dostepne: dostepne.total, aktywne: aktywne.total, przeterminowane },
        });
      },
      (error: Error) => {
        if (!ignore) setWynik({ key: reloadKey, error: error.message });
      },
    );
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  if (wynik?.error && !loading) {
    return <ErrorAlert message={wynik.error} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  // Przed pierwszą odpowiedzią dane są undefined – kafelki pokazują wtedy szary pasek w miejscu liczby.
  const dane = wynik?.dane;

  // Kafelek = karta Bootstrapa z linkiem do przefiltrowanej listy. stretched-link rozciąga link
  // na całą kartę, więc kliknąć można w dowolne miejsce.
  // https://getbootstrap.com/docs/5.3/helpers/stretched-link/
  function renderKafelek(etykieta: string, liczba: number | undefined, href: string, alarm = false) {
    // Czerwona obwódka tylko, gdy coś faktycznie wymaga uwagi (są przeterminowane).
    const wyroznij = alarm && liczba !== undefined && liczba > 0;
    return (
      <div className="col-6 col-lg-3">
        <div className={wyroznij ? "card h-100 pulpit-kafelek border-danger" : "card h-100 pulpit-kafelek"}>
          {/* flex-column + mt-auto przy liczbie: gdy etykieta zawinie się na telefonie w dwie linie,
              liczby w sąsiednich kafelkach i tak stoją na tej samej wysokości (przy dolnej krawędzi). */}
          <div className="card-body d-flex flex-column">
            {/* etykieta: nazwa kafelka jak opis na przyrządzie, liczba pod nią jak odczyt. */}
            <h2 className="etykieta mb-2">
              <Link href={href} className="stretched-link text-reset text-decoration-none">
                {etykieta}
              </Link>
            </h2>
            {liczba === undefined ? (
              // Placeholder Bootstrapa zajmuje tyle miejsca co liczba, więc kafelek nie zmienia
              // wysokości po załadowaniu danych. https://getbootstrap.com/docs/5.3/components/placeholders/
              <p className="pulpit-liczba placeholder-glow mt-auto mb-0" aria-hidden="true">
                <span className="placeholder col-5 rounded" />
              </p>
            ) : (
              <p className={wyroznij ? "pulpit-liczba text-danger-emphasis mt-auto mb-0" : "pulpit-liczba mt-auto mb-0"}>{liczba}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderPrzeterminowane() {
    if (!dane) return <LoadingSpinner />;

    const lista = dane.przeterminowane;
    if (lista.total === 0) {
      return <p className="text-body-secondary mb-0 p-3">Brak przeterminowanych wypożyczeń – wszystko oddane w terminie.</p>;
    }

    // list-group zamiast tabeli: jeden układ, który na telefonie po prostu zawija się w dwie linie,
    // więc nie trzeba osobnej wersji z kartami jak na liście wypożyczeń.
    return (
      <ul className="list-group list-group-flush">
        {lista.data.map((w) => (
          <li key={w.id} className="list-group-item py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-start column-gap-3 row-gap-1">
              <div className="text-break">
                <Link href={`/sprzet/${w.sprzet_id}`} className="link-wiersz">
                  {w.sprzet_nazwa}
                </Link>
                <span className="d-block small text-body-secondary">
                  {w.osoba} · {w.email}
                </span>
              </div>
              {/* Spóźnienie podane tekstem, nie tylko kolorem. */}
              <div className="small text-sm-end">
                <span className="text-nowrap">
                  Termin <span className="font-monospace">{w.termin_zwrotu}</span>
                </span>
                <span className="d-block fw-semibold text-danger-emphasis">
                  {dniTekst(dniPoTerminie(w.termin_zwrotu))} po terminie
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const przeterminowaneTotal = dane?.przeterminowane.total;

  return (
    <div aria-busy={loading}>
      <div className="row g-3 mb-4">
        {renderKafelek("Sprzęt łącznie", dane?.sprzet, "/sprzet")}
        {renderKafelek("Dostępny teraz", dane?.dostepne, "/sprzet?dostepny=true")}
        {/* „Aktywne” w API = wydane i jeszcze w terminie; przeterminowane liczymy osobno. */}
        {renderKafelek("Wypożyczone w terminie", dane?.aktywne, "/wypozyczenia?status=aktywne")}
        {renderKafelek("Przeterminowane", przeterminowaneTotal, "/wypozyczenia?status=przeterminowane", true)}
      </div>

      <section className="card" aria-labelledby="przeterminowane-naglowek">
        <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h2 id="przeterminowane-naglowek" className="h6 mb-0">
            Przeterminowane wypożyczenia
          </h2>
          {/* Link do pełnej listy tylko wtedy, gdy na pulpicie nie mieści się wszystko. */}
          {przeterminowaneTotal !== undefined && przeterminowaneTotal > PRZETERMINOWANE_LIMIT && (
            <Link href="/wypozyczenia?status=przeterminowane" className="small">
              Zobacz wszystkie ({przeterminowaneTotal})
            </Link>
          )}
        </div>
        {renderPrzeterminowane()}
      </section>
    </div>
  );
}
