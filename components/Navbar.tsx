"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSesja } from "@/components/SessionProvider";
import { useToast } from "@/components/ToastProvider";
import { wyloguj, type ApiError } from "@/lib/api-client";

// Struktura navbara wg dokumentacji Bootstrapa: https://getbootstrap.com/docs/5.3/components/navbar/
// Strona startowa „/” nie ma osobnego linku – prowadzi do niej logo (konwencja większości stron).
const links = [
  { href: "/sprzet", label: "Sprzęt" },
  { href: "/wypozyczenia", label: "Wypożyczenia" },
  { href: "/pulpit", label: "Pulpit" },
];

// Porównanie po prefiksie – dzięki temu na /sprzet/5 zaznaczony jest „Sprzęt”.
// Sam startsWith(href) nie wystarczy: "/sprzetX".startsWith("/sprzet") też dałby true.
function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Navbar() {
  // usePathname to hook działający tylko w komponencie klienckim – stąd "use client".
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const { zalogowany, login, sprawdzono, ustawSesje } = useSesja();
  const [wylogowywanie, setWylogowywanie] = useState(false);

  async function handleWyloguj() {
    setWylogowywanie(true);
    try {
      await wyloguj();
      ustawSesje({ zalogowany: false, login: null });
      showToast("Wylogowano");
      // Formularze (dodawanie, edycja, wydanie) są tylko dla opiekuna – wychodzimy z nich na listę.
      // Na pozostałych stronach zostajemy, znikają tylko przyciski akcji.
      if (pathname === "/sprzet/nowy" || pathname === "/wypozyczenia/nowe" || pathname.endsWith("/edycja")) {
        router.push("/sprzet");
      }
    } catch (error) {
      showToast((error as ApiError).message, "danger");
    } finally {
      setWylogowywanie(false);
    }
  }

  // next/link zmienia stronę bez przeładowania, więc rozwinięte menu na telefonie
  // zostałoby otwarte. Po każdej zmianie ścieżki zwijamy je ręcznie: Bootstrap
  // rozpoznaje stan collapse po klasie "show", więc jej usunięcie jest spójne z jego logiką.
  useEffect(() => {
    document.getElementById("glowne-menu")?.classList.remove("show");
    document.querySelector(".navbar-toggler")?.setAttribute("aria-expanded", "false");
  }, [pathname]);

  return (
    // navbar-lab: jasny wariant z app/theme.css (zamiast bg-primary + data-bs-theme="dark").
    <nav className="navbar navbar-expand-md navbar-lab">
      <div className="container">
        <Link className="navbar-brand fw-semibold d-flex align-items-center gap-2" href="/">
          {/* Znak: kratka z zeszytu laboratoryjnego i bursztynowy punkt pomiarowy.
              aria-hidden – to ozdobnik, nazwę strony podaje tekst obok. */}
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <rect x="1" y="1" width="22" height="22" rx="5" fill="var(--c-primary)" />
            <path d="M8.5 1v22M15.5 1v22M1 8.5h22M1 15.5h22" stroke="#fff" strokeOpacity="0.28" />
            <circle cx="15.5" cy="8.5" r="3" fill="var(--c-signal)" />
          </svg>
          Wypożyczalnia sprzętu
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#glowne-menu"
          aria-controls="glowne-menu"
          aria-expanded="false"
          aria-label="Przełącz nawigację"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="glowne-menu">
          <ul className="navbar-nav ms-auto">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li className="nav-item" key={link.href}>
                  <Link
                    className={active ? "nav-link active" : "nav-link"}
                    href={link.href}
                    // aria-current informuje czytniki ekranu, która strona jest bieżąca –
                    // sama klasa "active" to tylko informacja wizualna.
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            {/* Logowanie / wylogowanie. Do czasu odpowiedzi z /api/auth/sesja nie pokazujemy żadnego
                z przycisków – inaczej zalogowany opiekun widziałby przez chwilę „Zaloguj”. */}
            {sprawdzono && !zalogowany && (
              <li className="nav-item">
                <Link
                  className={isActive(pathname, "/logowanie") ? "nav-link active" : "nav-link"}
                  href="/logowanie"
                  aria-current={isActive(pathname, "/logowanie") ? "page" : undefined}
                >
                  Zaloguj
                </Link>
              </li>
            )}
            {zalogowany && (
              <li className="nav-item d-flex align-items-center">
                <span className="navbar-text small me-2 d-none d-lg-inline">{login}</span>
                <button type="button" className="btn btn-link nav-link" onClick={handleWyloguj} disabled={wylogowywanie}>
                  Wyloguj
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
