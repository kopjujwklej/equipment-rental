// Spinner Bootstrapa: https://getbootstrap.com/docs/5.3/components/spinners/
// role="status" sprawia, że czytnik ekranu odczyta tekst „Ładowanie…”; sam obrazek
// spinnera jest ukryty przed czytnikiem (aria-hidden), bo nic nie znaczy.
// Klasa loading-delayed (app/theme.css) pokazuje spinner dopiero po chwili – przy szybkiej
// odpowiedzi API nie mignie na ułamek sekundy.
export default function LoadingSpinner({ label = "Ładowanie…" }: { label?: string }) {
  return (
    <div className="loading-delayed d-flex justify-content-center align-items-center gap-2 py-5 text-body-secondary" role="status">
      <span className="spinner-border spinner-border-sm text-primary" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
