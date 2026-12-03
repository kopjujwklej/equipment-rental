import type { Metadata } from "next";
// Kolejność ma znaczenie: najpierw Bootstrap, potem motyw, który nadpisuje jego zmienne.
import "bootstrap/dist/css/bootstrap.min.css";
import "./theme.css";
import BootstrapClient from "@/components/BootstrapClient";
import Navbar from "@/components/Navbar";
import ToastProvider from "@/components/ToastProvider";

// Eksport metadata działa tylko w komponentach serwerowych – layout nim jest (brak "use client").
// template pozwala podstronom podać sam tytuł, np. "Sprzęt" → "Sprzęt | Wypożyczalnia sprzętu".
export const metadata: Metadata = {
  title: {
    default: "Wypożyczalnia sprzętu koła naukowego",
    template: "%s | Wypożyczalnia sprzętu",
  },
  description: "Ewidencja sprzętu koła naukowego oraz rejestr wydań i zwrotów",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Bootstrap ustawia płynne przewijanie (scroll-behavior: smooth). data-scroll-behavior mówi Next.js,
    // żeby wyłączał je na czas przejścia między stronami – nowa strona ma się pojawić od razu u góry,
    // a nie „przewijać się” do niej. Źródło: node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md
    <html lang="pl" data-scroll-behavior="smooth">
      <body>
        {/* Link dla osób korzystających z klawiatury – widoczny dopiero po otrzymaniu focusa. */}
        <a className="visually-hidden-focusable" href="#tresc">
          Przejdź do treści
        </a>
        {/* ToastProvider jest komponentem klienckim, ale layout zostaje serwerowy:
            children przekazane z serwera są renderowane na serwerze mimo to. */}
        <ToastProvider>
          <Navbar />
          <main id="tresc" className="container py-4">
            {children}
          </main>
        </ToastProvider>
        <BootstrapClient />
      </body>
    </html>
  );
}
