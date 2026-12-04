import type { Metadata } from "next";
import SprzetSzczegoly from "./SprzetSzczegoly";

// Strona dynamiczna – [id] w nazwie katalogu to parametr z adresu, np. /sprzet/5 → id = "5".
// W Next.js 15+ params to Promise i trzeba go await-ować.
// Źródło: https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional
type Props = { params: Promise<{ id: string }> };

// Tytuł stały: nazwę sprzętu zna dopiero komponent kliencki po pobraniu danych z API,
// a strona nie może czytać bazy bezpośrednio (wymóg: interfejs korzysta tylko z API).
export const metadata: Metadata = { title: "Szczegóły sprzętu" };

export default async function SprzetSzczegolyPage({ params }: Props) {
  const { id } = await params;
  // Poprawność id (np. /sprzet/abc) sprawdza komponent – pokaże wtedy „Nie znaleziono”.
  return (
    <div className="container py-4">
      <SprzetSzczegoly id={id} />
    </div>
  );
}
