"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DostepnoscBadge from "@/components/DostepnoscBadge";
import EmptyState from "@/components/EmptyState";
import { useSesja } from "@/components/SessionProvider";
import ErrorAlert from "@/components/ErrorAlert";
import { getSprzetList, type Sprzet } from "@/lib/api-client";
import { etykietaKategorii } from "@/lib/etykiety";
import { KATEGORIE } from "@/lib/validation";

// Ile sprzętu pokazujemy w hero („na półce teraz”) i w sekcji „Sprzęt w ewidencji”.
const W_HERO = 3;
const W_SIATCE = 6;

type Dane = {
  wszystkie: number;
  dostepne: number;
  naPolce: Sprzet[];
  najnowsze: Sprzet[];
  kategorie: { kategoria: string; liczba: number }[];
};

// Ten sam wzorzec co w app/pulpit/Pulpit.tsx: wynik z kluczem przeładowania,
// zmiana klucza = trwa ładowanie, flaga ignore chroni przed nieaktualną odpowiedzią.
type Wynik = { key: number; dane?: Dane; error?: string };

export default function StronaStartowa() {
  const { zalogowany } = useSesja();
  const [wynik, setWynik] = useState<Wynik | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const loading = wynik?.key !== reloadKey;

  // Wszystko ze zwykłych list GET /api/sprzet: liczniki z pola "total" (pageSize: 1),
  // bez osobnego endpointu ze statystykami. Żądania idą równolegle.
  useEffect(() => {
    let ignore = false;
    Promise.all([
      getSprzetList({ pageSize: 1 }),
      getSprzetList({ dostepny: "true", sort: "nazwa", pageSize: W_HERO }),
      getSprzetList({ sort: "-utworzono", pageSize: W_SIATCE }),
      Promise.all(KATEGORIE.map((kategoria) => getSprzetList({ kategoria, pageSize: 1 }))),
    ]).then(
      ([wszystkie, dostepne, najnowsze, kategorie]) => {
        if (ignore) return;
        setWynik({
          key: reloadKey,
          dane: {
            wszystkie: wszystkie.total,
            dostepne: dostepne.total,
            naPolce: dostepne.data,
            najnowsze: najnowsze.data,
            kategorie: KATEGORIE.map((kategoria, i) => ({ kategoria, liczba: kategorie[i].total })),
          },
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

  const dane = loading ? undefined : wynik?.dane;
  const blad = loading ? undefined : wynik?.error;
  const ponow = () => setReloadKey((k) => k + 1);

  return (
    <>
      {/* ---------------------------------------------------------- Hero */}
      <section className="hero" aria-labelledby="hero-tytul">
        <div className="container">
          <div className="row align-items-center gy-5 gx-lg-5">
            <div className="col-lg-7">
              {/* wejscie-1..4: jednorazowe wejście po załadowaniu, kolejno co 60 ms (strona-startowa.css). */}
              <p className="etykieta wejscie wejscie-1">Koło naukowe · ewidencja sprzętu</p>
              <h1 id="hero-tytul" className="hero-tytul wejscie wejscie-2">
                Wypożycz sprzęt koła naukowego: od&nbsp;Arduino po&nbsp;drona
              </h1>
              <p className="hero-lead wejscie wejscie-3">
                Mikrokontrolery, mierniki, kamery i laptopy, z których korzysta całe koło. Sprawdź, co leży
                teraz na półce, i odbierz to od opiekuna – standardowo na&nbsp;7&nbsp;dni.
              </p>
              {/* Odczyt z API. Placeholder ma tę samą wysokość co tekst, więc nic nie przeskakuje. */}
              <p className="odczyt wejscie wejscie-3" aria-live="polite">
                <span className="odczyt-kropka" aria-hidden="true" />
                {dane ? (
                  <span>
                    <strong>{dane.dostepne}</strong> z {dane.wszystkie} sztuk dostępnych teraz
                  </span>
                ) : (
                  <span className="placeholder-glow" aria-hidden="true">
                    <span className="placeholder rounded" style={{ width: "16rem" }} />
                  </span>
                )}
              </p>
              <div className="d-flex flex-wrap gap-2 wejscie wejscie-4">
                <Link href="/sprzet" className="btn btn-primary btn-lg">
                  Przeglądaj sprzęt
                </Link>
                <Link href="/pulpit" className="btn btn-outline-primary btn-lg">
                  Panel opiekuna
                </Link>
              </div>
            </div>

            <div className="col-lg-5 wejscie wejscie-4">{renderNaPolce()}</div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Jak to działa */}
      <section className="sekcja" aria-labelledby="jak-tytul">
        <div className="container">
          <p className="etykieta">Trzy kroki</p>
          <h2 id="jak-tytul" className="sekcja-tytul">
            Jak działa wypożyczanie
          </h2>
          <ol className="kroki row g-4 list-unstyled mb-0">
            <li className="col-md-4">
              <span className="krok-numer">01</span>
              <IkonaLupa />
              <h3 className="h5 mt-3">Znajdź sprzęt w katalogu</h3>
              <p className="text-body-secondary mb-0">
                Przy każdej sztuce widać stan i dostępność. Filtrujesz po kategorii albo wpisujesz numer
                seryjny.
              </p>
            </li>
            <li className="col-md-4">
              <span className="krok-numer">02</span>
              <IkonaPudelko />
              <h3 className="h5 mt-3">Odbierz od opiekuna</h3>
              <p className="text-body-secondary mb-0">
                Opiekun zapisuje wydanie: kto bierze, adres e-mail i termin zwrotu – domyślnie za tydzień.
              </p>
            </li>
            <li className="col-md-4">
              <span className="krok-numer">03</span>
              <IkonaZwrot />
              <h3 className="h5 mt-3">Oddaj w terminie</h3>
              <p className="text-body-secondary mb-0">
                Po zwrocie sprzęt od razu wraca do puli dostępnych. Spóźnienia opiekun widzi na pulpicie.
              </p>
            </li>
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------------- Sprzęt w ewidencji */}
      <section className="sekcja sekcja-powierzchnia" aria-labelledby="sprzet-tytul">
        <div className="container">
          <div className="d-flex flex-wrap align-items-end justify-content-between column-gap-4">
            <div>
              <p className="etykieta">Katalog</p>
              <h2 id="sprzet-tytul" className="sekcja-tytul">
                Sprzęt w ewidencji
              </h2>
            </div>
            <Link href="/sprzet" className="link-strzalka mb-4">
              Cały katalog <span aria-hidden="true">→</span>
            </Link>
          </div>
          {renderEwidencja()}
        </div>
      </section>

      {/* ---------------------------------------------------------- Zamknięcie */}
      <section className="pas" aria-labelledby="pas-tytul">
        <div className="container d-flex flex-wrap align-items-center justify-content-between gap-4">
          <div>
            <h2 id="pas-tytul" className="h3 mb-2">
              Brakuje czegoś do projektu?
            </h2>
            <p className="mb-0">Zajrzyj do katalogu – może leży na półce koła.</p>
          </div>
          <Link href="/sprzet?dostepny=true" className="btn btn-light btn-lg">
            Pokaż dostępny sprzęt
          </Link>
        </div>
      </section>
    </>
  );

  // Panel w hero: kilka dostępnych sztuk, każda jako link do szczegółów.
  function renderNaPolce() {
    return (
      <div className="card panel-polka">
        <div className="card-header">
          <h2 className="etykieta mb-0">Na półce teraz</h2>
        </div>
        {blad ? (
          <div className="card-body">
            <ErrorAlert message={blad} onRetry={ponow} />
          </div>
        ) : !dane ? (
          // Placeholder o wysokości trzech wierszy – panel nie zmienia rozmiaru po załadowaniu.
          <ul className="list-group list-group-flush" aria-hidden="true">
            {Array.from({ length: W_HERO }, (_, i) => (
              <li key={i} className="list-group-item polka-wiersz placeholder-glow">
                <span className="placeholder col-7 rounded" />
                <span className="placeholder col-4 rounded mt-2 d-block" />
              </li>
            ))}
          </ul>
        ) : dane.naPolce.length === 0 ? (
          <p className="card-body text-body-secondary mb-0">Wszystko jest teraz wypożyczone – zajrzyj później.</p>
        ) : (
          <ul className="list-group list-group-flush">
            {dane.naPolce.map((s) => (
              <li key={s.id} className="list-group-item list-group-item-action polka-wiersz position-relative">
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div className="text-break">
                    <Link href={`/sprzet/${s.id}`} className="stretched-link fw-medium text-reset text-decoration-none">
                      {s.nazwa}
                    </Link>
                    <span className="d-block small text-body-secondary">
                      {etykietaKategorii(s.kategoria)} · <span className="font-monospace">{s.numer_seryjny}</span>
                    </span>
                  </div>
                  <DostepnoscBadge dostepny={s.dostepny} stan={s.stan} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {dane && dane.dostepne > dane.naPolce.length && (
          <div className="card-footer small">
            <Link href="/sprzet?dostepny=true">Wszystkie dostępne ({dane.dostepne})</Link>
          </div>
        )}
      </div>
    );
  }

  // Kategorie z liczbą sztuk + siatka ostatnio dodanego sprzętu.
  function renderEwidencja() {
    if (blad) return <ErrorAlert message={blad} onRetry={ponow} />;
    if (dane && dane.wszystkie === 0) {
      return (
        <EmptyState
          title="Ewidencja jest pusta"
          message="Opiekun nie dodał jeszcze żadnego sprzętu."
          action={
            zalogowany && (
              <Link href="/sprzet/nowy" className="btn btn-primary">
                Dodaj sprzęt
              </Link>
            )
          }
        />
      );
    }

    return (
      <div className="row g-4">
        <div className="col-lg-3">
          <h3 className="h6 text-body-secondary fw-normal mb-2">Kategorie</h3>
          <ul className="list-group">
            {KATEGORIE.map((kategoria) => {
              const liczba = dane?.kategorie.find((k) => k.kategoria === kategoria)?.liczba;
              return (
                <li key={kategoria} className="list-group-item list-group-item-action position-relative d-flex justify-content-between align-items-center">
                  <Link href={`/sprzet?kategoria=${kategoria}`} className="stretched-link text-reset text-decoration-none">
                    {etykietaKategorii(kategoria)}
                  </Link>
                  {/* Liczba w czytniku ekranu brzmi np. „Pomiarowe 2” – wystarczająco jasno w tym kontekście. */}
                  <span className="font-monospace small text-body-secondary">{liczba ?? "–"}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="col-lg-9">
          <h3 className="h6 text-body-secondary fw-normal mb-2">Ostatnio dodane</h3>
          <ul className="row g-3 list-unstyled mb-0">
            {(dane ? dane.najnowsze : Array.from({ length: W_SIATCE }, () => null)).map((s, i) => (
              // col-6 także na telefonie: dwie kolumny zamiast sześciu kart jedna pod drugą.
              <li key={s?.id ?? `p${i}`} className="col-6 col-xl-4">
                {s ? (
                  <div className="card h-100 karta-link">
                    <div className="card-body d-flex flex-column">
                      <span className="etykieta mb-2">{etykietaKategorii(s.kategoria)}</span>
                      <h4 className="h6 mb-1 text-break">
                        <Link href={`/sprzet/${s.id}`} className="stretched-link text-reset text-decoration-none">
                          {s.nazwa}
                        </Link>
                      </h4>
                      <span className="font-monospace small text-body-secondary mb-3">{s.numer_seryjny}</span>
                      <div className="mt-auto">
                        <DostepnoscBadge dostepny={s.dostepny} stan={s.stan} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="card h-100 karta-szkielet placeholder-glow" aria-hidden="true">
                    <div className="card-body">
                      <span className="placeholder col-4 rounded mb-3 d-block" />
                      <span className="placeholder col-9 rounded mb-2 d-block" />
                      <span className="placeholder col-6 rounded d-block" />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
}

// Ikony kroków: proste SVG z obrysem w kolorze motywu (currentColor). aria-hidden – znaczenie
// niesie nagłówek kroku obok, ikona jest tylko wizualną kotwicą.
function IkonaLupa() {
  return (
    <svg className="krok-ikona" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </svg>
  );
}

function IkonaPudelko() {
  return (
    <svg className="krok-ikona" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </svg>
  );
}

function IkonaZwrot() {
  return (
    <svg className="krok-ikona" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}
