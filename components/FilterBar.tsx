"use client";

import { useEffect, useId, type FormEvent } from "react";
import { KATEGORIA_ETYKIETY, pozycjeTekst, SORTOWANIE_ETYKIETY, STAN_ETYKIETY } from "@/lib/etykiety";

// Pasek filtrów listy sprzętu. Komponent niczego nie pobiera i nie zna URL-a – dostaje bieżące
// wartości w "values" i zgłasza zmiany rodzicowi. O tym, gdzie filtry są zapisane
// (query string), decyduje strona /sprzet.
// Formularze Bootstrapa: https://getbootstrap.com/docs/5.3/forms/overview/

export type FilterValues = {
  q: string;
  kategoria: string;
  stan: string;
  dostepny: string;
  sort: string;
};

// Pola zmieniane od razu (selecty). Wyszukiwarka ma osobny callback z opóźnieniem.
export type FilterKey = "kategoria" | "stan" | "dostepny" | "sort";

type Props = {
  // Filtry zapisane w URL (to według nich pobierana jest lista).
  values: FilterValues;
  // Tekst aktualnie wpisany w wyszukiwarkę – może wyprzedzać values.q o kilka znaków.
  // Trzyma go rodzic, żeby „Wyczyść filtry” (także przycisk w pustej liście) mógł wyczyścić pole.
  search: string;
  onSearchInput: (text: string) => void;
  // Wywoływane z opóźnieniem (debounce) – dopiero wtedy zmienia się URL i lista.
  onSearchChange: (q: string) => void;
  onChange: (key: FilterKey, value: string) => void;
  onClear: () => void;
  // Liczba wyników bieżącego wyszukiwania (undefined = jeszcze nieznana, np. pierwsze ładowanie).
  resultCount?: number;
};

// Ile ms po ostatnim wpisanym znaku wysyłamy wyszukiwanie. Bez opóźnienia każde naciśnięcie
// klawisza oznaczałoby osobne żądanie do API i zmianę URL.
const DEBOUNCE_MS = 300;

export default function FilterBar({ values, search, onSearchInput, onSearchChange, onChange, onClear, resultCount }: Props) {
  // useId daje unikalne id do powiązania <label htmlFor> z polem.
  const id = useId();

  // Debounce: każdy nowy znak uruchamia efekt od nowa, a funkcja cleanup (clearTimeout)
  // anuluje poprzedni timer. Wysyłka nastąpi dopiero, gdy przez 300 ms nic się nie zmieni.
  // Gdy tekst w polu zgadza się z URL, nie ma czego wysyłać.
  // Cleanup w efektach: https://react.dev/learn/synchronizing-with-effects#step-3-add-cleanup-if-needed
  useEffect(() => {
    const fraza = search.trim();
    if (fraza === values.q) return;
    const timer = setTimeout(() => onSearchChange(fraza), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, values.q, onSearchChange]);

  // Enter wysyła od razu, bez czekania na timer (i bez przeładowania strony).
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearchChange(search.trim());
  }

  const maFiltry = Boolean(values.q || values.kategoria || values.stan || values.dostepny);

  return (
    // panel-narzedzi (app/theme.css): biała powierzchnia z ramką, wspólna dla pasków nad listami.
    <form role="search" className="panel-narzedzi mb-3" onSubmit={handleSubmit}>
      <div className="row g-2 align-items-end">
        <div className="col-12 col-lg-4">
          <label htmlFor={`${id}-q`} className="form-label">
            Szukaj
          </label>
          {/* Lupa jest ozdobnikiem (aria-hidden) – pole ma już etykietę „Szukaj”. */}
          <div className="pole-szukaj">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5 21 21" />
            </svg>
            <input
              id={`${id}-q`}
              type="search"
              className="form-control"
              placeholder="Nazwa lub numer seryjny"
              value={search}
              maxLength={100}
              onChange={(event) => onSearchInput(event.target.value)}
            />
          </div>
        </div>

        <div className="col-6 col-md-3 col-lg-2">
          <label htmlFor={`${id}-kategoria`} className="form-label">
            Kategoria
          </label>
          <select
            id={`${id}-kategoria`}
            className="form-select"
            value={values.kategoria}
            onChange={(event) => onChange("kategoria", event.target.value)}
          >
            <option value="">Wszystkie</option>
            {Object.entries(KATEGORIA_ETYKIETY).map(([wartosc, etykieta]) => (
              <option key={wartosc} value={wartosc}>
                {etykieta}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-3 col-lg-2">
          <label htmlFor={`${id}-stan`} className="form-label">
            Stan
          </label>
          <select
            id={`${id}-stan`}
            className="form-select"
            value={values.stan}
            onChange={(event) => onChange("stan", event.target.value)}
          >
            <option value="">Wszystkie</option>
            {Object.entries(STAN_ETYKIETY).map(([wartosc, etykieta]) => (
              <option key={wartosc} value={wartosc}>
                {etykieta}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-3 col-lg-2">
          <label htmlFor={`${id}-dostepny`} className="form-label">
            Dostępność
          </label>
          <select
            id={`${id}-dostepny`}
            className="form-select"
            value={values.dostepny}
            onChange={(event) => onChange("dostepny", event.target.value)}
          >
            <option value="">Wszystkie</option>
            <option value="true">Dostępne</option>
            <option value="false">Niedostępne</option>
          </select>
        </div>

        <div className="col-6 col-md-3 col-lg-2">
          <label htmlFor={`${id}-sort`} className="form-label">
            Sortowanie
          </label>
          <select
            id={`${id}-sort`}
            className="form-select"
            value={values.sort}
            onChange={(event) => onChange("sort", event.target.value)}
          >
            {Object.entries(SORTOWANIE_ETYKIETY).map(([wartosc, etykieta]) => (
              <option key={wartosc} value={wartosc}>
                {etykieta}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bez aktywnych filtrów przycisk jest niewidoczny (klasa invisible = visibility: hidden),
          ale nadal zajmuje miejsce – lista pod spodem nie przeskakuje po wybraniu filtra.
          visibility: hidden ukrywa go też przed czytnikiem ekranu i klawiaturą. */}
      {/* px-0 py-1 zamiast p-0: przycisk ma ok. 30 px wysokości – WCAG 2.2 wymaga celu min. 24×24 px. */}
      <div className="d-flex justify-content-between align-items-center gap-2 mt-2">
        {/* aria-live="polite": czytnik ekranu ogłosi nową liczbę wyników po zmianie filtra,
            nie przerywając tego, co właśnie czyta. Pusty akapit trzyma wysokość wiersza. */}
        <p className="licznik mb-0" aria-live="polite">
          {resultCount === undefined ? "" : `Wyniki: ${pozycjeTekst(resultCount)}`}
        </p>
        <button type="button" className={maFiltry ? "btn btn-link btn-sm px-0 py-1" : "btn btn-link btn-sm px-0 py-1 invisible"} onClick={onClear}>
          Wyczyść filtry
        </button>
      </div>
    </form>
  );
}
