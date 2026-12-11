"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import DostepnoscBadge from "@/components/DostepnoscBadge";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import FilterBar, { type FilterKey, type FilterValues } from "@/components/FilterBar";
import LoadingSpinner from "@/components/LoadingSpinner";
import Pagination from "@/components/Pagination";
import { useSesja } from "@/components/SessionProvider";
import { getSprzetList, type Lista, type Sprzet, type SprzetQuery } from "@/lib/api-client";
import { etykietaKategorii } from "@/lib/etykiety";
import { KATEGORIE, SORTOWANIE_SPRZETU, STANY } from "@/lib/validation";

const PAGE_SIZE = 10;

// Zwraca wartość tylko, jeśli jest na liście dozwolonych; inaczej "" (= brak filtra).
// Dzięki temu ręcznie zepsuty adres (np. ?kategoria=xyz) nie kończy się błędem 400 z API,
// tylko pokazuje listę bez tego filtra.
function pick(value: string | null, allowed: readonly string[]): string {
  return value !== null && allowed.includes(value) ? value : "";
}

// Filtry czytamy z URL (query string) – adres z filtrami można odświeżyć, dodać do zakładek
// albo komuś wysłać i zobaczy tę samą listę.
function readFilters(params: URLSearchParams): FilterValues & { page: number } {
  const page = Number(params.get("page"));
  return {
    q: (params.get("q") ?? "").trim(),
    kategoria: pick(params.get("kategoria"), KATEGORIE),
    stan: pick(params.get("stan"), STANY),
    dostepny: pick(params.get("dostepny"), ["true", "false"]),
    sort: pick(params.get("sort"), SORTOWANIE_SPRZETU) || "nazwa",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

// Wynik ostatniego żądania. "key" mówi, dla jakiego zapytania go dostaliśmy.
type Wynik = { key: string; lista?: Lista<Sprzet>; error?: string };

export default function SprzetLista() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = readFilters(searchParams);
  const { zalogowany } = useSesja();

  const [wynik, setWynik] = useState<Wynik | null>(null);
  // Zwiększenie licznika = „pobierz jeszcze raz” (przycisk „Spróbuj ponownie”).
  const [reloadKey, setReloadKey] = useState(0);
  // Tekst w wyszukiwarce. Startuje z wartością z URL, potem zmienia się przy każdym znaku,
  // a do URL trafia z opóźnieniem (debounce w FilterBar).
  const [search, setSearch] = useState(filters.q);

  // Klucz bieżącego zapytania. Jeśli różni się od klucza wyniku, to trwa ładowanie –
  // nie trzeba osobnego stanu "loading" ustawianego w efekcie.
  const requestKey = `${searchParams.toString()}#${reloadKey}`;
  const loading = wynik?.key !== requestKey;

  useEffect(() => {
    // Flaga ignore: gdy filtry zmienią się, zanim przyjdzie odpowiedź, starsza odpowiedź
    // nie może nadpisać nowszej (wyścig żądań).
    // Źródło: https://react.dev/learn/synchronizing-with-effects#fetching-data
    let ignore = false;
    const f = readFilters(searchParams);
    // readFilters gwarantuje, że dostepny to "true", "false" albo "" – rzutowanie tylko informuje o tym TypeScript.
    getSprzetList({ ...f, dostepny: f.dostepny as SprzetQuery["dostepny"], pageSize: PAGE_SIZE }).then(
      (lista) => {
        if (!ignore) setWynik({ key: requestKey, lista });
      },
      (error: Error) => {
        if (!ignore) setWynik({ key: requestKey, error: error.message });
      },
    );
    return () => {
      ignore = true;
    };
  }, [searchParams, requestKey]);

  // Zmienia wybrane parametry w URL, resztę zostawia. Pusta wartość usuwa parametr.
  // Zmiana filtra usuwa "page" – po zawężeniu listy strona 5 mogłaby już nie istnieć.
  // router.replace (a nie push), żeby każdy wpisany znak nie tworzył wpisu w historii przeglądarki.
  // Źródło: https://nextjs.org/docs/app/api-reference/functions/use-router
  const updateUrl = useCallback(
    (changes: Record<string, string | number>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === "") params.delete(key);
        else params.set(key, String(value));
      }
      const zmianaStrony = "page" in changes;
      if (!zmianaStrony) params.delete("page");
      const text = params.toString();
      // Przy zmianie strony przewijamy na górę (nowa lista), przy filtrach nie –
      // użytkownik jest właśnie przy polach filtrów.
      router.replace(text ? `/sprzet?${text}` : "/sprzet", { scroll: zmianaStrony });
    },
    [searchParams, router],
  );

  // useCallback tylko tu: FilterBar ma onSearchChange w zależnościach efektu debounce –
  // nowa funkcja przy każdym renderze restartowałaby odliczanie 300 ms.
  const handleSearchChange = useCallback((q: string) => updateUrl({ q }), [updateUrl]);

  // Czyści filtry, ale zostawia wybrane sortowanie.
  function clearFilters() {
    setSearch("");
    router.replace(filters.sort === "nazwa" ? "/sprzet" : `/sprzet?sort=${filters.sort}`, { scroll: false });
  }

  const maFiltry = Boolean(filters.q || filters.kategoria || filters.stan || filters.dostepny);

  // Treść pod filtrami zależy od stanu (ładowanie / błąd / pusto / lista) – wydzielona do
  // funkcji, żeby zamiast zagnieżdżonych operatorów ?: móc użyć zwykłych if-ów.
  function renderContent() {
    // Pierwsze ładowanie albo ponowienie po błędzie – nie ma czego pokazać, więc spinner.
    if (!wynik || (loading && !wynik.lista)) return <LoadingSpinner />;

    if (wynik.error) {
      return <ErrorAlert message={wynik.error} onRetry={() => setReloadKey((k) => k + 1)} />;
    }

    const lista = wynik.lista!;

    if (lista.total === 0) {
      return maFiltry ? (
        <EmptyState
          title="Brak wyników"
          message="Żaden sprzęt nie pasuje do wybranych filtrów."
          action={
            <button type="button" className="btn btn-outline-primary" onClick={clearFilters}>
              Wyczyść filtry
            </button>
          }
        />
      ) : (
        <EmptyState
          title="Brak sprzętu"
          message={zalogowany ? "Dodaj pierwszy sprzęt koła naukowego." : "Opiekun nie dodał jeszcze żadnego sprzętu."}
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

    // Np. ?page=99 przy trzech stronach – są wyniki, ale nie na tej stronie.
    if (lista.data.length === 0) {
      return (
        <EmptyState
          title="Nie ma takiej strony"
          action={
            <button type="button" className="btn btn-outline-primary" onClick={() => updateUrl({ page: "" })}>
              Przejdź do pierwszej strony
            </button>
          }
        />
      );
    }

    // Przy zmianie filtrów zostawiamy poprzednią listę (przygaszoną) zamiast spinnera –
    // strona nie „skacze”, a aria-busy informuje czytnik ekranu, że treść się zmienia.
    return (
      <div aria-busy={loading} className={loading ? "opacity-50" : undefined}>
        {/* Od md (≥768 px): tabela. Elementy z display: none (d-none) są pomijane przez czytniki
            ekranu i przez getByRole w Playwright, więc dwie wersje w DOM nie powodują duplikatów.
            https://getbootstrap.com/docs/5.3/utilities/display/#hiding-elements */}
        <div className="d-none d-md-block">
          {/* tabela / tabela-ramka: wygląd tabel panelu z app/theme.css. */}
          <div className="table-responsive tabela-ramka">
            <table className="table table-hover align-middle mb-0 tabela">
              <caption className="visually-hidden">Lista sprzętu</caption>
              {/* Stałe proporcje kolumn: bez nich przeglądarka dobiera szerokości do treści,
                  więc kolumny „skakały” przy każdej zmianie filtra. */}
              <colgroup>
                <col style={{ width: "38%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "18%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Nazwa</th>
                  <th scope="col">Kategoria</th>
                  <th scope="col">Numer seryjny</th>
                  <th scope="col">Dostępność</th>
                </tr>
              </thead>
              <tbody>
                {lista.data.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/sprzet/${s.id}`} className="link-wiersz text-break">
                        {s.nazwa}
                      </Link>
                    </td>
                    <td className="text-body-secondary">{etykietaKategorii(s.kategoria)}</td>
                    <td className="font-monospace small text-break">{s.numer_seryjny}</td>
                    <td>
                      <DostepnoscBadge dostepny={s.dostepny} stan={s.stan} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Telefon: karty zamiast tabeli. stretched-link rozciąga kliknięcie linku na całą kartę
            (większy cel dotyku). https://getbootstrap.com/docs/5.3/helpers/stretched-link/ */}
        <ul className="list-unstyled d-md-none d-grid gap-2 mb-0">
          {lista.data.map((s) => (
            // karta-link (app/theme.css): ramka w kolorze motywu i focus na całej karcie – jak na stronie startowej.
            <li key={s.id} className="card karta-link">
              <div className="card-body py-3">
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div className="text-break">
                    <span className="etykieta d-block mb-1">{etykietaKategorii(s.kategoria)}</span>
                    <Link href={`/sprzet/${s.id}`} className="stretched-link link-wiersz">
                      {s.nazwa}
                    </Link>
                  </div>
                  <DostepnoscBadge dostepny={s.dostepny} stan={s.stan} />
                </div>
                <p className="font-monospace small text-body-secondary text-break mb-0 mt-1">{s.numer_seryjny}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-3">
          <Pagination
            page={lista.page}
            pageSize={lista.pageSize}
            total={lista.total}
            onPageChange={(page) => updateUrl({ page })}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <FilterBar
        values={filters}
        search={search}
        onSearchInput={setSearch}
        onSearchChange={handleSearchChange}
        onChange={(key: FilterKey, value) => updateUrl({ [key]: value })}
        onClear={clearFilters}
        resultCount={wynik?.lista?.total}
      />
      {renderContent()}
    </>
  );
}
