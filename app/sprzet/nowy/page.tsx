import type { Metadata } from "next";
import Link from "next/link";
import SprzetForm from "@/components/SprzetForm";

export const metadata: Metadata = { title: "Dodaj sprzęt" };

// Strona serwerowa (ma metadata); sam formularz jest komponentem klienckim.
export default function NowySprzetPage() {
  return (
    <div className="container py-4">
      <nav aria-label="Ścieżka nawigacji">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link href="/sprzet">Sprzęt</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Dodaj
          </li>
        </ol>
      </nav>

      <p className="etykieta mb-1">Katalog</p>
      <h1 className="h3 mb-3">Dodaj sprzęt</h1>
      {/* col-lg-8: na szerokim ekranie formularz nie rozciąga się na całą szerokość. */}
      <div className="row">
        <div className="col-lg-8">
          <div className="card karta-formularza">
            <div className="card-body">
              <SprzetForm />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
