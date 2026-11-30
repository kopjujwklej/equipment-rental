import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wypożyczalnia sprzętu koła naukowego",
  description: "Ewidencja sprzętu oraz rejestr wydań i zwrotów",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
