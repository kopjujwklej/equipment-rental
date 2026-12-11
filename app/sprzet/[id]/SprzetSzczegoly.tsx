"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import DostepnoscBadge from "@/components/DostepnoscBadge";
import EmptyState from "@/components/EmptyState";
import ErrorAlert from "@/components/ErrorAlert";
import LoadingSpinner from "@/components/LoadingSpinner";
import Pagination from "@/components/Pagination";
import { useSesja } from "@/components/SessionProvider";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import {
  ApiError,
  deleteSprzet,
  getSprzet,
  getWypozyczenia,
  zwrocWypozyczenie,
  type Lista,
  type SprzetSzczegoly as SprzetDane,
  type Wypozyczenie,
} from "@/lib/api-client";
import { dzisiaj, etykietaKategorii, etykietaStanu } from "@/lib/etykiety";

const HISTORIA_PAGE_SIZE = 5;

// Wynik żądań razem z kluczem zapytania, dla którego przyszedł. Gdy klucz wyniku różni się
// od bieżącego, dane są w trakcie ładowania (ten sam pomysł co na liście sprzętu).
// Błąd to zawsze ApiError (tak działa lib/api-client.ts) – jego status odróżnia 404 od awarii.
type Wynik = { key: string; sprzet?: SprzetDane; historia?: Lista<Wypozyczenie>; error?: ApiError };

export default function SprzetSzczegoly({ id }: { id: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const { zalogowany } = useSesja();

  // Id z adresu to tekst. Niepoprawne (np. "abc", "-1") od razu traktujemy jak „nie znaleziono”,
  // bez wysyłania żądania, na które API i tak odpowiedziałoby 400.
  const sprzetId = Number(id);
  const poprawneId = Number.isInteger(sprzetId) && sprzetId > 0;

  const [wynik, setWynik] = useState<Wynik | null>(null);
  // Strona historii jest w stanie komponentu, a nie w URL – to szczegół widoku, nie filtr.
  const [historiaPage, setHistoriaPage] = useState(1);
  // Zwiększenie licznika = pobierz wszystko jeszcze raz (po zwrocie, po błędzie, „Spróbuj ponownie”).
  const [reloadKey, setReloadKey] = useState(0);

  // Które okno potwierdzenia jest otwarte (najwyżej jedno naraz).
  const [confirm, setConfirm] = useState<"usun" | "zwrot" | null>(null);
  const [busy, setBusy] = useState(false);
  // Komunikat 409 przy usuwaniu – zostaje na stronie, dopóki użytkownik go nie zamknie.
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Po udanym usunięciu przechodzimy na listę dopiero, gdy modal się zamknie (patrz handleModalClose).
  const redirectAfterClose = useRef(false);

  const requestKey = `${id}#${historiaPage}#${reloadKey}`;
  const loading = wynik?.key !== requestKey;

  // Szczegóły i historia (API sortuje od najnowszych) pobierane równolegle przez Promise.all –
  // jeden wynik, jeden stan ładowania. Flaga ignore chroni przed nadpisaniem nowszych danych
  // starszą odpowiedzią. Źródło: https://react.dev/learn/synchronizing-with-effects#fetching-data
  useEffect(() => {
    if (!poprawneId) return;
    let ignore = false;
    Promise.all([
      getSprzet(sprzetId),
      getWypozyczenia({ sprzetId, page: historiaPage, pageSize: HISTORIA_PAGE_SIZE }),
    ]).then(
      ([sprzet, historia]) => {
        if (!ignore) setWynik({ key: requestKey, sprzet, historia });
      },
      (error: ApiError) => {
        if (!ignore) setWynik({ key: requestKey, error });
      },
    );
    return () => {
      ignore = true;
    };
  }, [poprawneId, sprzetId, historiaPage, requestKey]);

  // useCallback, bo ConfirmModal ma onClose w zależnościach swojego efektu.
  // Wywoływane po zamknięciu modala (także po animacji) – dopiero wtedy bezpiecznie zmieniamy
  // stronę. Przejście przy otwartym modalu zostawiłoby na ekranie ciemne tło Bootstrapa.
  const handleModalClose = useCallback(() => {
    setConfirm(null);
    if (redirectAfterClose.current) {
      redirectAfterClose.current = false;
      router.push("/sprzet");
    }
  }, [router]);

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteSprzet(sprzetId);
      showToast("Usunięto sprzęt");
      redirectAfterClose.current = true;
    } catch (error) {
      // 409 = sprzęt ma historię wypożyczeń. Komunikat z API jest już czytelny,
      // pokazujemy go na stronie (alert zostaje, toast by zniknął po kilku sekundach).
      if (error instanceof ApiError && error.status === 409) {
        setDeleteError(error.message);
      } else {
        showToast((error as ApiError).message, "danger");
      }
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  async function handleZwrot(wypozyczenieId: number) {
    setBusy(true);
    try {
      await zwrocWypozyczenie(wypozyczenieId, dzisiaj());
      showToast("Zarejestrowano zwrot");
    } catch (error) {
      showToast((error as ApiError).message, "danger");
    } finally {
      setBusy(false);
      setConfirm(null);
      // Odświeżamy w obu przypadkach – po błędzie (np. 409 „już zwrócone”) dane też mogły się zmienić.
      setHistoriaPage(1);
      setReloadKey((k) => k + 1);
    }
  }

  // Zawartość karty „Historia”. Ładowanie i błąd obsługuje już cała strona niżej.
  function renderHistoria(lista: Lista<Wypozyczenie>) {
    if (lista.total === 0) {
      return (
        <div className="card-body">
          <EmptyState title="Brak wypożyczeń" message="Ten sprzęt nie był jeszcze wypożyczany." />
        </div>
      );
    }

    // Przy zmianie strony historii poprzednia tabela zostaje (przygaszona) do czasu odpowiedzi.
    // Tabela bez card-body – sięga krawędzi karty, jak tabela w katalogu (klasa .tabela).
    return (
      <div aria-busy={loading} className={loading ? "opacity-50" : undefined}>
        <div className="table-responsive">
          <table className="table align-middle mb-0 tabela">
            <caption className="visually-hidden">Historia wypożyczeń, od najnowszych</caption>
            <thead>
              <tr>
                <th scope="col">Osoba</th>
                <th scope="col">Wydano</th>
                <th scope="col">Termin</th>
                <th scope="col">Zwrot</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {lista.data.map((w) => (
                <tr key={w.id}>
                  {/* text-nowrap, nie text-break: tabela i tak przewija się w poziomie (table-responsive),
                      a text-break łamał nazwiska w środku słowa („Kowa-lski”) na wąskim ekranie. */}
                  <td className="text-nowrap">{w.osoba}</td>
                  <td className="text-nowrap font-monospace small">{w.data_wydania}</td>
                  <td className="text-nowrap font-monospace small">{w.termin_zwrotu}</td>
                  <td className="text-nowrap font-monospace small">{w.data_zwrotu ?? "—"}</td>
                  <td>
                    <StatusBadge status={w.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination zwraca null przy jednej stronie – wtedy stopka karty też nie powinna się pojawić. */}
        {lista.total > lista.pageSize && (
          <div className="card-footer">
            <Pagination page={lista.page} pageSize={lista.pageSize} total={lista.total} onPageChange={setHistoriaPage} />
          </div>
        )}
      </div>
    );
  }

  // ---------- Stany: nie znaleziono / ładowanie / błąd ----------

  if (!poprawneId || wynik?.error?.status === 404) {
    return (
      <div className="stan-pusty">
        <h1 className="h4 mb-2">Nie znaleziono sprzętu</h1>
        <p className="text-body-secondary">Sprzęt mógł zostać usunięty albo adres jest niepoprawny.</p>
        <Link href="/sprzet" className="btn btn-outline-primary">
          Wróć do listy sprzętu
        </Link>
      </div>
    );
  }

  // Spinner tylko, gdy nie mamy jeszcze żadnych danych. Przy odświeżeniu po akcji zostawiamy
  // poprzednie dane na ekranie, żeby strona nie mrugała.
  if (!wynik || (loading && !wynik.sprzet)) return <LoadingSpinner />;

  if (wynik.error) {
    return <ErrorAlert message={wynik.error.message} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  const s = wynik.sprzet!;
  const historia = wynik.historia!;
  const aktywne = s.aktywne_wypozyczenie;

  // Dlaczego nie można wypożyczyć – pokazane obok wyłączonego przycisku.
  let powodNiedostepnosci = "";
  if (!s.dostepny) {
    powodNiedostepnosci = aktywne
      ? "Sprzęt jest wypożyczony – najpierw zarejestruj zwrot."
      : `Sprzętu w stanie „${etykietaStanu(s.stan).toLowerCase()}” nie można wypożyczyć.`;
  }

  return (
    <>
      {/* Okruszki: https://getbootstrap.com/docs/5.3/components/breadcrumb/ */}
      <nav aria-label="Ścieżka nawigacji">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link href="/sprzet">Sprzęt</Link>
          </li>
          <li className="breadcrumb-item active text-break" aria-current="page">
            {s.nazwa}
          </li>
        </ol>
      </nav>

      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div className="text-break">
          <p className="etykieta mb-1">{etykietaKategorii(s.kategoria)}</p>
          <h1 className="h3 mb-2">{s.nazwa}</h1>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <DostepnoscBadge dostepny={s.dostepny} stan={s.stan} />
            <span className="font-monospace small text-body-secondary">{s.numer_seryjny}</span>
          </div>
        </div>

        {/* Akcje zmieniające dane – tylko dla zalogowanego opiekuna. */}
        {zalogowany && (
          <div>
            <div className="d-flex flex-wrap gap-2">
              {s.dostepny ? (
                <Link href={`/wypozyczenia/nowe?sprzetId=${s.id}`} className="btn btn-primary">
                  Wypożycz
                </Link>
              ) : (
                // Link nie ma stanu „wyłączony”, więc dla niedostępnego sprzętu pokazujemy
                // wyłączony przycisk, a aria-describedby łączy go z wyjaśnieniem pod spodem.
                <button type="button" className="btn btn-outline-secondary" disabled aria-describedby="powod-niedostepnosci">
                  Wypożycz
                </button>
              )}
              {aktywne && (
                <button type="button" className="btn btn-primary" onClick={() => setConfirm("zwrot")}>
                  Zwróć
                </button>
              )}
              <Link href={`/sprzet/${s.id}/edycja`} className="btn btn-outline-secondary">
                Edytuj
              </Link>
              {/* Akcja niszcząca: czerwona i odsunięta od pozostałych. */}
              <button type="button" className="btn btn-outline-danger ms-sm-2" onClick={() => setConfirm("usun")}>
                Usuń
              </button>
            </div>
            {powodNiedostepnosci && (
              <p id="powod-niedostepnosci" className="small text-body-secondary mb-0 mt-2">
                {powodNiedostepnosci}
              </p>
            )}
          </div>
        )}
      </div>

      {deleteError && (
        // Alert z przyciskiem zamknięcia sterowanym przez React (bez JS Bootstrapa).
        <div className="alert alert-warning d-flex align-items-start justify-content-between gap-2" role="alert">
          <span>{deleteError}</span>
          <button type="button" className="btn-close" aria-label="Zamknij komunikat" onClick={() => setDeleteError(null)} />
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-5">
          <section className="card h-100" aria-labelledby="dane-naglowek">
            <div className="card-header">
              <h2 id="dane-naglowek" className="h6 mb-0">
                Dane sprzętu
              </h2>
            </div>
            <div className="card-body">
              {/* dane-lista (app/theme.css): siatka „etykieta | wartość” z liniami między wierszami. */}
              <dl className="dane-lista">
                <dt>Kategoria</dt>
                <dd>{etykietaKategorii(s.kategoria)}</dd>
                <dt>Numer seryjny</dt>
                <dd className="font-monospace text-break">{s.numer_seryjny}</dd>
                <dt>Stan</dt>
                <dd>{etykietaStanu(s.stan)}</dd>
                <dt>Opis</dt>
                <dd className="text-break">{s.opis ?? <span className="text-body-secondary">brak</span>}</dd>
                <dt>Dodano</dt>
                {/* utworzono to "YYYY-MM-DD HH:MM:SS" (datetime z SQLite) – pokazujemy samą datę. */}
                <dd className="font-monospace">{s.utworzono.slice(0, 10)}</dd>
              </dl>
            </div>
          </section>
        </div>

        {/* Zwykły blok, nie d-grid: element siatki CSS ma min-width: auto i nie zwęża się poniżej
            szerokości tabeli, więc table-responsive nie mógłby przewijać – strona wyjechałaby w bok. */}
        <div className="col-lg-7">
          {aktywne && (
            <section
              className={aktywne.status === "przeterminowane" ? "card border-danger mb-4" : "card border-primary mb-4"}
              aria-labelledby="aktywne-naglowek"
            >
              <div className="card-header d-flex justify-content-between align-items-center gap-2">
                <h2 id="aktywne-naglowek" className="h6 mb-0">
                  Aktywne wypożyczenie
                </h2>
                <StatusBadge status={aktywne.status} />
              </div>
              <div className="card-body">
                <dl className="dane-lista">
                  <dt>Osoba</dt>
                  <dd className="text-break">{aktywne.osoba}</dd>
                  <dt>E-mail</dt>
                  <dd className="text-break">
                    <a href={`mailto:${aktywne.email}`}>{aktywne.email}</a>
                  </dd>
                  <dt>Wydano</dt>
                  <dd className="font-monospace">{aktywne.data_wydania}</dd>
                  <dt>Termin zwrotu</dt>
                  <dd className={aktywne.status === "przeterminowane" ? "font-monospace text-danger fw-semibold" : "font-monospace"}>
                    {aktywne.termin_zwrotu}
                  </dd>
                  {aktywne.uwagi && (
                    <>
                      <dt>Uwagi</dt>
                      <dd className="text-break">{aktywne.uwagi}</dd>
                    </>
                  )}
                </dl>
              </div>
            </section>
          )}

          <section className="card" aria-labelledby="historia-naglowek">
            <div className="card-header">
              <h2 id="historia-naglowek" className="h6 mb-0">
                Historia wypożyczeń
              </h2>
            </div>
            {renderHistoria(historia)}
          </section>
        </div>
      </div>

      <ConfirmModal
        show={confirm === "usun"}
        title="Usunąć sprzęt?"
        message={
          <>
            Czy na pewno usunąć <strong>{s.nazwa}</strong>? Tej operacji nie można cofnąć.
          </>
        }
        busy={busy}
        onConfirm={handleDelete}
        onClose={handleModalClose}
      />
      {aktywne && (
        <ConfirmModal
          show={confirm === "zwrot"}
          title="Zarejestrować zwrot?"
          message={
            <>
              Zwrot <strong>{s.nazwa}</strong> od: {aktywne.osoba}. Jako datę zwrotu zapiszemy dzisiejszą ({dzisiaj()}).
            </>
          }
          confirmLabel="Zwróć"
          confirmVariant="primary"
          busy={busy}
          onConfirm={() => handleZwrot(aktywne.id)}
          onClose={handleModalClose}
        />
      )}
    </>
  );
}
