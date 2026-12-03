"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

// Modal Bootstrapa sterowany z Reacta przez prop "show".
// Struktura HTML wg https://getbootstrap.com/docs/5.3/components/modal/
// Sterowanie przez JS API (Modal.getOrCreateInstance, show, hide, zdarzenie hidden.bs.modal):
// https://getbootstrap.com/docs/5.3/components/modal/#methods
//
// Dlaczego JS Bootstrapa, a nie samo przełączanie klas w React? Bootstrap robi za nas
// tło (backdrop), blokadę przewijania strony, zamykanie Esc i pułapkę focusa (Tab nie wychodzi
// poza okno) – to wymagania dostępności modala, których nie chcemy pisać od nowa.
type Props = {
  show: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  // Kolor przycisku potwierdzenia: czerwony dla usuwania, granatowy np. dla zwrotu.
  confirmVariant?: "danger" | "primary";
  // true w trakcie żądania – przyciski zablokowane, żeby nie wysłać go dwa razy.
  busy?: boolean;
  onConfirm: () => void;
  // Wywoływane po zamknięciu okna w dowolny sposób (Anuluj, X, Esc, kliknięcie w tło).
  onClose: () => void;
};

export default function ConfirmModal({
  show,
  title,
  message,
  confirmLabel = "Usuń",
  confirmVariant = "danger",
  busy = false,
  onConfirm,
  onClose,
}: Props) {
  const modalRef = useRef<HTMLDivElement>(null);
  // Element, który miał focus przed otwarciem (zwykle przycisk „Usuń”) – po zamknięciu
  // wracamy do niego, żeby osoba z klawiatury nie zaczynała od początku strony.
  const previousFocus = useRef<HTMLElement | null>(null);
  // useId daje unikalne id – kilka modali na stronie nie będzie miało tego samego.
  const titleId = useId();
  // aria-describedby: czytnik ekranu po otwarciu odczyta nie tylko tytuł, ale i treść pytania.
  const messageId = useId();

  // Otwieranie i zamykanie po zmianie "show". import() zwraca już załadowany moduł
  // (ładuje go BootstrapClient), więc nie pobiera pliku drugi raz.
  useEffect(() => {
    const element = modalRef.current;
    if (!element) return;
    let cancelled = false;
    import("bootstrap/dist/js/bootstrap.bundle.min.js").then(({ Modal }) => {
      // Gdyby "show" zmieniło się, zanim import się zakończył, ten wynik jest już nieaktualny.
      if (cancelled) return;
      const modal = Modal.getOrCreateInstance(element);
      if (show) {
        previousFocus.current = document.activeElement as HTMLElement | null;
        modal.show();
      } else {
        modal.hide();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [show]);

  // Bootstrap zamyka okno sam (Esc, tło, data-bs-dismiss), więc rodzic musi się o tym
  // dowiedzieć, inaczej jego "show" zostałoby true i okno nie dałoby się otworzyć ponownie.
  useEffect(() => {
    const element = modalRef.current;
    if (!element) return;
    function handleHidden() {
      previousFocus.current?.focus();
      onClose();
    }
    element.addEventListener("hidden.bs.modal", handleHidden);
    return () => element.removeEventListener("hidden.bs.modal", handleHidden);
  }, [onClose]);

  return (
    <div className="modal fade" ref={modalRef} tabIndex={-1} aria-labelledby={titleId} aria-describedby={messageId} aria-hidden="true">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5" id={titleId}>
              {title}
            </h2>
            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Zamknij" disabled={busy} />
          </div>
          <div className="modal-body" id={messageId}>
            {message}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline-secondary" data-bs-dismiss="modal" disabled={busy}>
              Anuluj
            </button>
            <button type="button" className={`btn btn-${confirmVariant}`} onClick={onConfirm} disabled={busy}>
              {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
