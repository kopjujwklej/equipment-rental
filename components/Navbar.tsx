"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Struktura navbara wg dokumentacji Bootstrapa: https://getbootstrap.com/docs/5.3/components/navbar/
const links = [
  { href: "/", label: "Pulpit" },
  { href: "/sprzet", label: "Sprzęt" },
  { href: "/wypozyczenia", label: "Wypożyczenia" },
];

// Pulpit porównujemy dokładnie (inaczej "/" pasowałby do każdej ścieżki),
// pozostałe po prefiksie – dzięki temu na /sprzet/5 zaznaczony jest „Sprzęt”.
function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Navbar() {
  // usePathname to hook działający tylko w komponencie klienckim – stąd "use client".
  const pathname = usePathname();

  // next/link zmienia stronę bez przeładowania, więc rozwinięte menu na telefonie
  // zostałoby otwarte. Po każdej zmianie ścieżki zwijamy je ręcznie: Bootstrap
  // rozpoznaje stan collapse po klasie "show", więc jej usunięcie jest spójne z jego logiką.
  useEffect(() => {
    document.getElementById("glowne-menu")?.classList.remove("show");
    document.querySelector(".navbar-toggler")?.setAttribute("aria-expanded", "false");
  }, [pathname]);

  return (
    <nav className="navbar navbar-expand-md bg-primary" data-bs-theme="dark">
      <div className="container">
        <Link className="navbar-brand fw-semibold" href="/">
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
          </ul>
        </div>
      </div>
    </nav>
  );
}
