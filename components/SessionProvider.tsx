"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getSesja, type Sesja } from "@/lib/api-client";

// Stan sesji opiekuna dostępny w całym interfejsie (navbar, przyciski akcji).
// Ten sam wzorzec co ToastProvider: kontekst Reacta w app/layout.tsx.
// https://react.dev/learn/passing-data-deeply-with-context
//
// Ciasteczko sesji jest httpOnly, więc JavaScript go nie widzi – stan pobieramy z GET /api/auth/sesja.
// To tylko informacja dla wyglądu (pokaż/ukryj przyciski). O dostępie i tak decyduje serwer:
// proxy.ts i requireSession() w route handlerach.

type SessionContextValue = Sesja & {
  // false do czasu pierwszej odpowiedzi API.
  sprawdzono: boolean;
  // Ustawienie stanu po zalogowaniu / wylogowaniu – bez ponownego pytania API.
  ustawSesje: (sesja: Sesja) => void;
};

const NIEZALOGOWANY: Sesja = { zalogowany: false, login: null };

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSesja(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSesja musi być użyty wewnątrz <SessionProvider>");
  }
  return context;
}

export default function SessionProvider({ children }: { children: ReactNode }) {
  const [sesja, setSesja] = useState<Sesja>(NIEZALOGOWANY);
  const [sprawdzono, setSprawdzono] = useState(false);

  // Raz, przy wejściu na stronę. Błąd sieci = traktujemy jak brak sesji (przyciski ukryte).
  useEffect(() => {
    let ignore = false;
    getSesja()
      .catch(() => NIEZALOGOWANY)
      .then((wynik) => {
        if (ignore) return;
        setSesja(wynik);
        setSprawdzono(true);
      });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <SessionContext.Provider value={{ ...sesja, sprawdzono, ustawSesje: setSesja }}>{children}</SessionContext.Provider>
  );
}
