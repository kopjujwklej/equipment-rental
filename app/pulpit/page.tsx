import type { Metadata } from "next";
import Link from "next/link";
import TylkoOpiekun from "@/components/TylkoOpiekun";
import Pulpit from "./Pulpit";

export const metadata: Metadata = { title: "Pulpit" };

// Pulpit opiekuna (przeniesiony z „/”, gdzie jest teraz strona startowa).
// Strona serwerowa (nagłówek i przyciski), dane pobiera komponent kliencki Pulpit przez API.
export default function PulpitPage() {
  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
        <div>
          <p className="etykieta mb-1">Panel opiekuna</p>
          <h1 className="h3 mb-0">Pulpit</h1>
        </div>
        <TylkoOpiekun>
          <div className="d-flex flex-wrap gap-2">
            <Link href="/sprzet/nowy" className="btn btn-outline-primary">
              Dodaj sprzęt
            </Link>
            <Link href="/wypozyczenia/nowe" className="btn btn-primary">
              Wydaj sprzęt
            </Link>
          </div>
        </TylkoOpiekun>
      </div>
      <Pulpit />
    </div>
  );
}
