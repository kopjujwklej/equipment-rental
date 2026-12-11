"use client";

import type { ReactNode } from "react";
import { useSesja } from "@/components/SessionProvider";

// Pokazuje zawartość (np. przycisk „Dodaj sprzęt”) tylko zalogowanemu opiekunowi.
// Osobny komponent kliencki, bo strony serwerowe (np. app/sprzet/page.tsx) nie mogą użyć hooka useSesja.
// Ukrycie przycisku to tylko wygoda – bez sesji serwer i tak odrzuci zmianę (401).
export default function TylkoOpiekun({ children }: { children: ReactNode }) {
  const { zalogowany } = useSesja();
  return zalogowany ? children : null;
}
