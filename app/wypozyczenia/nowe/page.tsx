import type { Metadata } from "next";
import Link from "next/link";
import NoweWypozyczenie from "./NoweWypozyczenie";

export const metadata: Metadata = { title: "Wydaj sprzęt" };

// W Next.js 15+ searchParams strony to Promise – trzeba go await-ować.
// Źródło: https://nextjs.org/docs/app/api-reference/file-conventions/page#searchparams-optional
// Czytamy go tutaj (a nie useSearchParams w kliencie), więc nie potrzeba <Suspense>.
type Props = { searchParams: Promise<{ sprzetId?: string | string[] }> };

export default async function NoweWypozyczeniePage({ searchParams }: Props) {
  const { sprzetId } = await searchParams;
  // Niepoprawny parametr (np. ?sprzetId=abc albo podany dwa razy) po prostu ignorujemy.
  const id = Number(sprzetId);
  const poprawneId = typeof sprzetId === "string" && Number.isInteger(id) && id > 0 ? id : undefined;

  return (
    <div className="container py-4">
      <nav aria-label="Ścieżka nawigacji">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link href="/wypozyczenia">Wypożyczenia</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Wydaj sprzęt
          </li>
        </ol>
      </nav>

      <p className="etykieta mb-1">Wypożyczenia</p>
      <h1 className="h3 mb-3">Wydaj sprzęt</h1>
      <div className="row g-4">
        <div className="col-lg-8">
          <NoweWypozyczenie sprzetId={poprawneId} />
        </div>
        {/* Zasady wydania – stały tekst, więc renderuje go serwer. Na telefonie pod formularzem
            (kolejność w HTML = kolejność czytania: najpierw formularz, potem objaśnienia). */}
        <aside className="col-lg-4" aria-labelledby="zasady-naglowek">
          <div className="panel-narzedzi">
            <h2 id="zasady-naglowek" className="etykieta">
              Zasady wydania
            </h2>
            <ul className="zasady-lista mb-0">
              <li>Wydać można tylko sprzęt sprawny i niewypożyczony – inny nie pojawi się na liście.</li>
              <li>Domyślny termin zwrotu to 7 dni od wydania. Można go zmienić.</li>
              <li>Zwrot rejestruje opiekun na stronie sprzętu albo na liście wypożyczeń.</li>
              <li>Po terminie wypożyczenie trafia na pulpit jako przeterminowane.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
