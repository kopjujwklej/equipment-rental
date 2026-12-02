"use client";

import { useEffect } from "react";

// Ładuje JavaScript Bootstrapa (collapse w navbarze, później modale i toasty).
// Musi to być komponent kliencki: kod Bootstrapa korzysta z `window` i `document`,
// których nie ma podczas renderowania na serwerze. useEffect uruchamia się dopiero
// w przeglądarce, po zamontowaniu, a dynamiczny import() nie dołącza tego kodu do renderu serwerowego.
// Wzorzec ze specyfikacji projektu (docs/SPEC.md §5), por. https://nextjs.org/docs/app/getting-started/server-and-client-components
export default function BootstrapClient() {
  useEffect(() => {
    import("bootstrap/dist/js/bootstrap.bundle.min.js");
  }, []);

  // Komponent niczego nie wyświetla – istnieje tylko dla efektu ubocznego.
  return null;
}
