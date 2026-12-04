import type { Metadata } from "next";
import SprzetEdycja from "./SprzetEdycja";

// W Next.js 15+ params to Promise i trzeba go await-ować.
// Źródło: https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional
type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Edycja sprzętu" };

export default async function SprzetEdycjaPage({ params }: Props) {
  const { id } = await params;
  // Dane pobiera komponent kliencki przez API (strony nie czytają bazy bezpośrednio).
  return (
    <div className="container py-4">
      <SprzetEdycja id={id} />
    </div>
  );
}
