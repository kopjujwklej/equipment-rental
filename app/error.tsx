"use client";

import Link from "next/link";
import { useEffect } from "react";

// Granica błędów dla wszystkich stron: nieoczekiwany wyjątek podczas renderowania pokazuje ten
// ekran zamiast białej strony. Musi być komponentem klienckim (to React Error Boundary).
// Błędy z API obsługują same strony (ErrorAlert) – tu trafia tylko to, czego nikt nie złapał.
// W Next.js 16 komponent dostaje retry() (ponowne pobranie i render segmentu).
// Źródło: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md
// oraz https://nextjs.org/docs/app/api-reference/file-conventions/error
// Nazwa ErrorPage, a nie Error jak w dokumentacji – żeby nie przesłaniać wbudowanej klasy Error.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Szczegóły tylko w konsoli. Treści błędu nie pokazujemy użytkownikowi – w wersji
    // produkcyjnej Next i tak ją ukrywa, a techniczny komunikat nic mu nie powie.
    console.error(error);
  }, [error]);

  return (
    <div className="container py-4">
      <div className="text-center border rounded bg-body py-5 px-3" role="alert">
        <h1 className="h4 mb-2">Coś poszło nie tak</h1>
        <p className="text-body-secondary">Wystąpił nieoczekiwany błąd. Spróbuj ponownie albo wróć do pulpitu.</p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => retry()}>
            Spróbuj ponownie
          </button>
          <Link href="/pulpit" className="btn btn-outline-primary">
            Przejdź do pulpitu
          </Link>
        </div>
      </div>
    </div>
  );
}
