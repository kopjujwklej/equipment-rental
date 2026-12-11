"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingSpinner from "@/components/LoadingSpinner";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/StatusBadge";
import { useSesja } from "@/components/SessionProvider";
import { useToast } from "@/components/ToastProvider";
import { getWypozyczenia, zwrocWypozyczenie, type ApiError, type Lista, type Wypozyczenie } from "@/lib/api-client";
import { dniPoTerminie, dniTekst, dzisiaj, pozycjeTekst } from "@/lib/etykiety";

const PAGE_SIZE = 10;
const DEBOUNCE_MS = 300;
const STATUSY = ["aktywne", "przeterminowane", "zwrocone"] as const;
type Status = (typeof STATUSY)[number];

// Filtry z URL – jak na liście sprzętu: adres można odświeżyć albo komuś wysłać.
// Nieznany status (ręcznie wpisany w adres) traktujemy jak brak filtra zamiast błędu 400 z API.
function readFilters(params: URLSearchParams): { q: string; status: Status | ""; page: number } {
  const status = params.get("status") ?? "";
  const page = Number(params.get("page"));
  return {
    q: (params.get("q") ?? "").trim(),
    status: (STATUSY as readonly string[]).includes(status) ? (status as Status) : "",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

// Wynik ostatniego żądania z kluczem zapytania – różny klucz = trwa ładowanie (jak w SprzetLista).
type Wynik = { key: string; lista?: Lista<Wypozyczenie>; error?: string };

export default function WypozyczeniaLista() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = readFilters(searchParams);
  const { showToast } = useToast();
  const { zalogowany } = useSesja();
  const id = useId();

  const [wynik, setWynik] = useState<Wynik | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState(filters.q);

  // Zwrot: które wypożyczenie zwracamy i czy okno jest otwarte. Osobno, bo treść okna
  // musi zostać na ekranie także w trakcie animacji zamykania.
  const [doZwrotu, setDoZwrotu] = useState<Wypozyczenie | null>(null);
  const [showZwrot, setShowZwrot] = useState(false);
  const [busy, setBusy] = useState(false);

  const requestKey = `${searchParams.toString()}#${reloadKey}`;
  const loading = wynik?.key !== requestKey;

  // Pobieranie z flagą ignore (wyścig żądań).
  // Źródło: https://react.dev/learn/synchronizing-with-effects#fetching-data
  useEffect(() => {
    let ignore = false;
    const f = readFilters(searchParams);
    getWypozyczenia({ ...f, pageSize: PAGE_SIZE }).then(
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

  // Zmiana parametrów w URL – ta sama zasada co w SprzetLista (replace, filtr kasuje page).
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
      router.replace(text ? `/wypozyczenia?${text}` : "/wypozyczenia", { scroll: zmianaStrony });
    },
    [searchParams, router],
  );

  // Debounce wyszukiwarki: URL (i żądanie do API) zmienia się dopiero 300 ms po ostatnim znaku.
  // Cleanup: https://react.dev/learn/synchronizing-with-effects#step-3-add-cleanup-if-needed
  useEffect(() => {
    const fraza = search.trim();
    if (fraza === filters.q) return;
    const timer = setTimeout(() => updateUrl({ q: fraza }), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, filters.q, updateUrl]);

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    updateUrl({ q: search.trim() });
  }

  function clearFilters() {
    setSearch("");
    router.replace("/wypozyczenia", { scroll: false });
  }

  function openZwrot(w: Wypozyczenie) {
    setDoZwrotu(w);
    setShowZwrot(true);
  }

  // useCallback, bo ConfirmModal ma onClose w zależnościach efektu.
  const handleModalClose = useCallback(() => setShowZwrot(false), []);

  async function handleZwrot() {
    if (!doZwrotu) return;
    setBusy(true);
    try {
      await zwrocWypozyczenie(doZwrotu.id, dzisiaj());
      showToast("Zarejestrowano zwrot");
    } catch (error) {
      showToast((error as ApiError).message, "danger");
    } finally {
      setBusy(false);
      setShowZwrot(false);
      // Odświeżenie listy po każdej próbie – po błędzie (np. 409 „już zwrócone”) dane też mogły się zmienić.
      setReloadKey((k) => k + 1);
    }
  }

  const maFiltry = Boolean(filters.q || filters.status);

  // Termin zwrotu; przy przeterminowanych dodatkowo „X dni po terminie” – informacja tekstem,
  // nie tylko czerwonym paskiem przy wierszu.
  function renderTermin(w: Wypozyczenie) {
    return (
      <>
        <span className="text-nowrap font-monospace">{w.termin_zwrotu}</span>
        {w.status === "przeterminowane" && (
          <span className="d-block small fw-semibold text-danger-emphasis">
            {dniTekst(dniPoTerminie(w.termin_zwrotu))} po terminie
          </span>
        )}
      </>
    );
  }

  function renderZwrotButton(w: Wypozyczenie, className: string) {
    // Zwrot rejestruje tylko zalogowany opiekun (bez sesji API i tak odpowie 401).
    if (w.status === "zwrocone" || !zalogowany) return null;
    // aria-label zaczyna się od widocznego tekstu „Zwróć” (komenda głosowa „kliknij Zwróć” działa),
    // a dalej mówi, KTÓRE wypożyczenie – w tabeli jest wiele takich samych przycisków.
    return (
      <button
        type="button"
        className={className}
        onClick={() => openZwrot(w)}
        aria-label={`Zwróć: ${w.sprzet_nazwa}, ${w.osoba}`}
      >
        Zwróć
      </button>
    );
  }

  function renderContent() {
    if (!wynik || (loading && !wynik.lista)) return <LoadingSpinner />;

    if (wynik.error) {
      return <ErrorAlert message={wynik.error} onRetry={() => setReloadKey((k) => k + 1)} />;
    }

    const lista = wynik.lista!;

    if (lista.total === 0) {
      return maFiltry ? (
        <EmptyState
          title="Brak wyników"
          message="Żadne wypożyczenie nie pasuje do wybranych filtrów."
          action={
            <button type="button" className="btn btn-outline-primary" onClick={clearFilters}>
              Wyczyść filtry
            </button>
          }
        />
      ) : (
        <EmptyState
          title="Brak wypożyczeń"
          message="Nie zarejestrowano jeszcze żadnego wydania sprzętu."
          action={
            zalogowany && (
              <Link href="/wypozyczenia/nowe" className="btn btn-primary">
                Wydaj sprzęt
              </Link>
            )
          }
        />
      );
    }

    // Np. po zwrocie ostatniej pozycji na ostatniej stronie przy filtrze „Aktywne”.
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

    return (
      <div aria-busy={loading} className={loading ? "opacity-50" : undefined}>
        {/* Od md: tabela. Wersja ukryta przez d-none nie trafia do czytnika ekranu.
            https://getbootstrap.com/docs/5.3/utilities/display/#hiding-elements */}
        <div className="d-none d-md-block">
          <div className="table-responsive tabela-ramka">
            <table className="table table-hover align-middle mb-0 tabela">
              <caption className="visually-hidden">Lista wypożyczeń, od najnowszych</caption>
              {/* Stałe proporcje kolumn – jak w katalogu, kolumny nie „skaczą” przy filtrowaniu. */}
              <colgroup>
                <col style={{ width: "24%" }} />
                <col style={{ width: "26%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "9%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Sprzęt</th>
                  <th scope="col">Osoba</th>
                  <th scope="col">Wydano</th>
                  <th scope="col">Termin zwrotu</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Akcje</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {lista.data.map((w) => (
                  // wiersz-po-terminie (app/theme.css): czerwony pasek przy pierwszej komórce –
                  // przeterminowane widać od razu, a tekst w wierszu zostaje na białym tle.
                  <tr key={w.id} className={w.status === "przeterminowane" ? "wiersz-po-terminie" : undefined}>
                    <td>
                      <Link href={`/sprzet/${w.sprzet_id}`} className="link-wiersz text-break">
                        {w.sprzet_nazwa}
                      </Link>
                    </td>
                    <td className="text-break">
                      {w.osoba}
                      <span className="d-block small text-body-secondary">{w.email}</span>
                    </td>
                    <td className="text-nowrap font-monospace">{w.data_wydania}</td>
                    <td>{renderTermin(w)}</td>
                    <td>
                      <StatusBadge status={w.status} />
                      {w.data_zwrotu && <span className="d-block small text-body-secondary font-monospace mt-1">{w.data_zwrotu}</span>}
                    </td>
                    <td className="text-end">{renderZwrotButton(w, "btn btn-sm btn-outline-primary")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Telefon: karty. Bez stretched-link – w karcie jest przycisk „Zwróć”, a rozciągnięty
            link przykryłby go i kliknięcie otwierałoby sprzęt zamiast zwrotu. */}
        <ul className="list-unstyled d-md-none d-grid gap-2 mb-0">
          {lista.data.map((w) => (
            <li key={w.id} className={w.status === "przeterminowane" ? "card border-danger" : "card"}>
              <div className="card-body py-3">
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <Link href={`/sprzet/${w.sprzet_id}`} className="link-wiersz text-break">
                    {w.sprzet_nazwa}
                  </Link>
                  <StatusBadge status={w.status} />
                </div>
                <p className="mb-1 mt-1 text-break">
                  {w.osoba} <span className="small text-body-secondary">· {w.email}</span>
                </p>
                <p className="small mb-0">
                  Wydano <span className="font-monospace">{w.data_wydania}</span> · termin {renderTermin(w)}
                  {w.data_zwrotu && (
                    <span className="d-block text-body-secondary">
                      Zwrócono <span className="font-monospace">{w.data_zwrotu}</span>
                    </span>
                  )}
                </p>
                {renderZwrotButton(w, "btn btn-outline-primary w-100 mt-3")}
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
      {/* Ten sam wygląd co FilterBar w katalogu (panel-narzedzi, lupa, licznik wyników). */}
      <form role="search" className="panel-narzedzi mb-3" onSubmit={handleSearchSubmit}>
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-8 col-lg-6">
            <label htmlFor={`${id}-q`} className="form-label">
              Szukaj
            </label>
            <div className="pole-szukaj">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5 21 21" />
              </svg>
              <input
                id={`${id}-q`}
                type="search"
                className="form-control"
                placeholder="Osoba lub e-mail"
                value={search}
                maxLength={100}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-4 col-lg-3">
            <label htmlFor={`${id}-status`} className="form-label">
              Status
            </label>
            <select
              id={`${id}-status`}
              className="form-select"
              value={filters.status}
              onChange={(event) => updateUrl({ status: event.target.value })}
            >
              <option value="">Wszystkie</option>
              <option value="aktywne">Aktywne (w terminie)</option>
              <option value="przeterminowane">Przeterminowane</option>
              <option value="zwrocone">Zwrócone</option>
            </select>
          </div>
        </div>
        {/* invisible zamiast warunkowego renderowania – przycisk zajmuje miejsce zawsze,
            więc lista nie przeskakuje po wybraniu filtra (jak w FilterBar). */}
        {/* px-0 py-1: cel kliknięcia min. 24 px wysokości (WCAG 2.2), jak w FilterBar. */}
        <div className="d-flex justify-content-between align-items-center gap-2 mt-2">
          {/* Licznik wyników ogłaszany przez czytnik ekranu po zmianie filtra – jak w FilterBar. */}
          <p className="licznik mb-0" aria-live="polite">
            {wynik?.lista ? `Wyniki: ${pozycjeTekst(wynik.lista.total)}` : ""}
          </p>
          <button
            type="button"
            className={maFiltry ? "btn btn-link btn-sm px-0 py-1" : "btn btn-link btn-sm px-0 py-1 invisible"}
            onClick={clearFilters}
          >
            Wyczyść filtry
          </button>
        </div>
      </form>

      {renderContent()}

      <ConfirmModal
        show={showZwrot}
        title="Zarejestrować zwrot?"
        message={
          doZwrotu && (
            <>
              Zwrot <strong>{doZwrotu.sprzet_nazwa}</strong> od: {doZwrotu.osoba}. Jako datę zwrotu zapiszemy
              dzisiejszą (<span className="text-nowrap">{dzisiaj()}</span>).
            </>
          )
        }
        confirmLabel="Zwróć"
        confirmVariant="primary"
        busy={busy}
        onConfirm={handleZwrot}
        onClose={handleModalClose}
      />
    </>
  );
}
