// Odznaka dostępności sprzętu. Pole dostepny z API mówi tylko „tak/nie”; stan pozwala
// dodatkowo powiedzieć DLACZEGO sprzęt jest niedostępny (SPEC §2: dostępny = sprawny
// i niewypożyczony). Jeśli sprzęt jest sprawny, a mimo to niedostępny, to jest wypożyczony.
type Props = {
  dostepny: boolean;
  stan: string;
};

export default function DostepnoscBadge({ dostepny, stan }: Props) {
  if (dostepny) return <span className="badge text-bg-success">Dostępny</span>;
  if (stan === "uszkodzony") return <span className="badge text-bg-danger">Uszkodzony</span>;
  if (stan === "w_naprawie") return <span className="badge text-bg-warning">W naprawie</span>;
  return <span className="badge text-bg-secondary">Wypożyczony</span>;
}
