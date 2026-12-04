import StronaStartowa from "./StronaStartowa";
// Style tylko strony startowej (luźniejsze odstępy, tło w kratkę). Globalny CSS można importować
// w dowolnym komponencie App Routera; trzymamy go osobno, żeby nie mieszać z motywem panelu.
import "./strona-startowa.css";

// Strona startowa dla członków koła. Bez własnego metadata.title – obowiązuje domyślny tytuł
// z app/layout.tsx („Wypożyczalnia sprzętu koła naukowego”).
// Dane (liczby, przykładowy sprzęt) pobiera komponent kliencki przez API.
export default function Home() {
  return <StronaStartowa />;
}
