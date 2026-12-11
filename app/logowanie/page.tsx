import type { Metadata } from "next";
import LogowanieForm from "./LogowanieForm";

export const metadata: Metadata = { title: "Logowanie" };

// ?next= to adres, na który wracamy po zalogowaniu (ustawia go proxy.ts przy przekierowaniu).
// Przyjmujemy tylko ścieżkę w obrębie aplikacji: "/coś", ale nie "//inna-domena.pl" ani "/\inna-domena.pl",
// które przeglądarka potraktowałaby jak adres innej strony (podatność „open redirect”).
function bezpiecznyPowrot(next: string | string[] | undefined): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/pulpit";
  }
  return next;
}

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default async function LogowaniePage({ searchParams }: Props) {
  const { next } = await searchParams;

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-sm-10 col-md-7 col-lg-5">
          <p className="etykieta mb-1">Panel opiekuna</p>
          <h1 className="h3 mb-2">Logowanie</h1>
          <p className="text-body-secondary mb-3">
            Przeglądanie sprzętu i wypożyczeń jest dostępne dla wszystkich. Dodawanie, edycja, wydania i zwroty –
            tylko dla opiekuna koła.
          </p>
          <div className="card karta-formularza">
            <div className="card-body">
              <LogowanieForm powrot={bezpiecznyPowrot(next)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
