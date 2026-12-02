// Alert Bootstrapa: https://getbootstrap.com/docs/5.3/components/alerts/
// role="alert" – czytnik ekranu od razu ogłasza treść błędu.
// onRetry jest opcjonalne: bez niego (np. błąd, którego ponowienie nic nie zmieni) przycisku nie ma.
type Props = {
  message: string;
  onRetry?: () => void;
};

export default function ErrorAlert({ message, onRetry }: Props) {
  return (
    <div className="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-outline-danger btn-sm" onClick={onRetry}>
          Spróbuj ponownie
        </button>
      )}
    </div>
  );
}
