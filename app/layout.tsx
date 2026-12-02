import type { Metadata } from "next";
// Kolejność ma znaczenie: najpierw Bootstrap, potem motyw, który nadpisuje jego zmienne.
import "bootstrap/dist/css/bootstrap.min.css";
import "./theme.css";
import BootstrapClient from "@/components/BootstrapClient";
import Navbar from "@/components/Navbar";

// Eksport metadata działa tylko w komponentach serwerowych – layout nim jest (brak "use client").
// template pozwala podstronom podać sam tytuł, np. "Sprzęt" → "Sprzęt | Wypożyczalnia sprzętu".
export const metadata: Metadata = {
  title: {
    default: "Wypożyczalnia sprzętu koła naukowego",
    template: "%s | Wypożyczalnia sprzętu",
  },
  description: "Ewidencja sprzętu koła naukowego oraz rejestr wydań i zwrotów",
  applicationName: "Wypożyczalnia sprzętu",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body>
        {/* Link dla osób korzystających z klawiatury – widoczny dopiero po otrzymaniu focusa. */}
        <a className="visually-hidden-focusable" href="#tresc">
          Przejdź do treści
        </a>
        <Navbar />
        <main id="tresc" className="container py-4">
          {children}
        </main>
        <BootstrapClient />
      </body>
    </html>
  );
}
