// Odznaka dostępności sprzętu. Pole dostepny z API mówi tylko „tak/nie”; stan pozwala
// dodatkowo powiedzieć DLACZEGO sprzęt jest niedostępny (SPEC §2: dostępny = sprawny
// i niewypożyczony). Jeśli sprzęt jest sprawny, a mimo to niedostępny, to jest wypożyczony.
// Wygląd (kropka + tekst na jasnym tle) – klasy .status-* w app/theme.css.
type Props = {
  dostepny: boolean;
  stan: string;
};

export default function DostepnoscBadge({ dostepny, stan }: Props) {
  if (dostepny) return <span className="status status-dostepny">Dostępny</span>;
  if (stan === "uszkodzony") return <span className="status status-uszkodzony">Uszkodzony</span>;
  if (stan === "w_naprawie") return <span className="status status-naprawa">W naprawie</span>;
  return <span className="status status-wypozyczony">Wypożyczony</span>;
}
