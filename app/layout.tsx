import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Link from "next/link";
// Kolejność ma znaczenie: najpierw Bootstrap, potem motyw, który nadpisuje jego zmienne.
import "bootstrap/dist/css/bootstrap.min.css";
import "./theme.css";
import BootstrapClient from "@/components/BootstrapClient";
import Navbar from "@/components/Navbar";
import SessionProvider from "@/components/SessionProvider";
import ToastProvider from "@/components/ToastProvider";

// Fonty przez next/font (część Next.js, bez dodatkowej zależności): pliki są pobierane przy buildzie
// i serwowane z naszej domeny, więc przeglądarka nie łączy się z Google, a tekst nie „przeskakuje”
// po załadowaniu fontu (next/font dobiera zapasowy font o tych samych wymiarach).
// latin-ext = polskie znaki. variable = font dostępny jako zmienna CSS, używana w app/theme.css.
// Źródło: https://nextjs.org/docs/app/getting-started/fonts
const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});
// Pismo o stałej szerokości do numerów seryjnych, dat i liczb – „odczyt z przyrządu”.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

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
    <html lang="pl" data-scroll-behavior="smooth" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className="d-flex flex-column min-vh-100">
        {/* Link dla osób korzystających z klawiatury – widoczny dopiero po otrzymaniu focusa. */}
        <a className="visually-hidden-focusable" href="#tresc">
          Przejdź do treści
        </a>
        {/* ToastProvider jest komponentem klienckim, ale layout zostaje serwerowy:
            children przekazane z serwera są renderowane na serwerze mimo to. */}
        <ToastProvider>
          {/* SessionProvider: stan logowania opiekuna dla navbara i przycisków akcji. */}
          <SessionProvider>
            <Navbar />
            {/* Bez klasy container: strona startowa ma sekcje na całą szerokość ekranu, więc każda
                strona sama decyduje o swoim kontenerze (strony panelu: <div className="container py-4">).
                flex-grow-1 dopycha stopkę do dołu ekranu przy krótkiej treści. */}
            <main id="tresc" className="flex-grow-1">
              {children}
            </main>
            <footer className="stopka small">
              <div className="container d-flex flex-wrap align-items-center justify-content-between column-gap-4 py-2">
                <span className="py-2">Wypożyczalnia sprzętu koła naukowego</span>
                <nav aria-label="Stopka" className="d-flex column-gap-3">
                  <Link href="/sprzet">Katalog sprzętu</Link>
                  <Link href="/wypozyczenia">Wypożyczenia</Link>
                  <Link href="/pulpit">Pulpit opiekuna</Link>
                </nav>
              </div>
            </footer>
          </SessionProvider>
        </ToastProvider>
        <BootstrapClient />
      </body>
    </html>
  );
}
