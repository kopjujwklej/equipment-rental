import Link from "next/link";
import Pulpit from "./Pulpit";

// Strona serwerowa (nagłówek i przyciski), dane pobiera komponent kliencki Pulpit przez API.
// Bez własnego metadata.title – obowiązuje domyślny tytuł z app/layout.tsx.
export default function Home() {
  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="h3 mb-0">Pulpit</h1>
        <div className="d-flex flex-wrap gap-2">
          <Link href="/sprzet/nowy" className="btn btn-outline-primary">
            Dodaj sprzęt
          </Link>
          <Link href="/wypozyczenia/nowe" className="btn btn-primary">
            Wydaj sprzęt
          </Link>
        </div>
      </div>
      <Pulpit />
    </>
  );
}
