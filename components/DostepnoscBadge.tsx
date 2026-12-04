// Odznaka dostępności sprzętu. Pole dostepny z API mówi tylko „tak/nie”; stan pozwala
// dodatkowo powiedzieć DLACZEGO sprzęt jest niedostępny (SPEC §2: dostępny = sprawny
// i niewypożyczony). Jeśli sprzęt jest sprawny, a mimo to niedostępny, to jest wypożyczony.
// Wygląd (kropka + tekst na jasnym tle) – klasy .status-* w app/theme.css.
type Props = {
  dostepny: boolean;
  stan: string;
};

export default function DostepnoscBadge({ dostepny, stan }: Props) {
  if (dostepny) return <span className="status status-ok">Dostępny</span>;
  if (stan === "uszkodzony") return <span className="status status-blad">Uszkodzony</span>;
  if (stan === "w_naprawie") return <span className="status status-uwaga">W naprawie</span>;
  return <span className="status status-neutralny">Wypożyczony</span>;
}
