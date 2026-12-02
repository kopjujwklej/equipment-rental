"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

// Powiadomienia „Zapisano” / „Usunięto”. Toast Bootstrapa:
// https://getbootstrap.com/docs/5.3/components/toasts/
// Kontekst Reacta (createContext + useContext): https://react.dev/learn/passing-data-deeply-with-context
//
// Dlaczego kontekst? Toast wywołuje się w głębi drzewa (np. w formularzu), a wyświetla w jednym
// stałym miejscu ekranu. Provider jest w app/layout.tsx, więc toast przeżywa przejście na inną
// stronę – np. „Zapisano” po zapisie formularza i przekierowaniu na listę.

type ToastVariant = "success" | "danger";

type ToastData = {
  id: number;
  message: string;
  variant: ToastVariant;
};

type ToastContextValue = {
  showToast: (message: string, variant?: ToastVariant) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

// Użycie w komponencie: const { showToast } = useToast(); showToast("Zapisano");
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast musi być użyty wewnątrz <ToastProvider>");
  }
  return context;
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  // Licznik do kluczy – w ref, bo jego zmiana nie ma powodować ponownego renderu.
  const nextId = useRef(1);

  // useCallback: ta sama funkcja przy każdym renderze, więc komponenty, które dodadzą
  // showToast do zależności useEffect, nie będą uruchamiać efektu bez potrzeby.
  const showToast = useCallback((message: string, variant: ToastVariant = "success") => {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, message, variant }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Prawy dolny róg; z-index nad modalem (1055), żeby toast było widać także przy otwartym oknie. */}
      <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1090 }}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onHidden={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Pojedynczy toast. Pokazanie, automatyczne ukrycie po czasie i animację robi JS Bootstrapa;
// po zdarzeniu hidden.bs.toast usuwamy wpis ze stanu, żeby lista nie rosła w nieskończoność.
function ToastItem({ toast, onHidden }: { toast: ToastData; onHidden: (id: number) => void }) {
  const toastRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = toastRef.current;
    if (!element) return;
    function handleHidden() {
      onHidden(toast.id);
    }
    element.addEventListener("hidden.bs.toast", handleHidden);
    import("bootstrap/dist/js/bootstrap.bundle.min.js").then(({ Toast }) => {
      // Błąd zostaje dłużej niż sukces – trzeba zdążyć go przeczytać.
      Toast.getOrCreateInstance(element, { delay: toast.variant === "danger" ? 7000 : 4000 }).show();
    });
    return () => element.removeEventListener("hidden.bs.toast", handleHidden);
  }, [toast.id, toast.variant, onHidden]);

  const isError = toast.variant === "danger";
  return (
    <div
      ref={toastRef}
      className={`toast align-items-center text-bg-${toast.variant} border-0`}
      // Wg dokumentacji Bootstrapa: błąd ogłaszany od razu (alert/assertive), sukces grzecznie
      // (status/polite) – czytnik dokończy bieżące zdanie. Focus NIE przechodzi na toast.
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <div className="d-flex">
        <div className="toast-body">{toast.message}</div>
        <button type="button" className="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Zamknij" />
      </div>
    </div>
  );
}
