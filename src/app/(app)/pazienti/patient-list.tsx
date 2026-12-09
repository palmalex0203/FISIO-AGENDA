"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronIcon, SearchIcon } from "@/components/icons";
import { inputBase } from "@/components/ui";
import { fullName, normalize, scheduleSummary } from "@/lib/format";
import type { PatientStatus, PatientWithSlots } from "@/lib/types";

const FILTERS: { value: PatientStatus; label: string }[] = [
  { value: "attivo", label: "In trattamento" },
  { value: "concluso", label: "Conclusi" },
];

export function PatientList({ patients }: { patients: PatientWithSlots[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<PatientStatus>("attivo");

  const counts = useMemo(
    () => ({
      attivo: patients.filter((p) => p.status === "attivo").length,
      concluso: patients.filter((p) => p.status === "concluso").length,
    }),
    [patients],
  );

  const q = normalize(query.trim());
  // Con una ricerca in corso si cerca fra tutti i pazienti, non solo nella scheda scelta
  const shown = patients.filter((p) => {
    if (!q) return p.status === status;
    const haystack = normalize(
      [p.first_name, p.last_name, p.condition, p.cooperative, p.address, p.phone, p.fiscal_code].filter(Boolean).join(" "),
    );
    return q.split(/\s+/).every((word) => haystack.includes(word));
  });

  if (patients.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-linea bg-foglio px-4 py-6 text-grafite">
        Non hai ancora pazienti. Tocca + in basso per aggiungere il primo.
      </p>
    );
  }

  return (
    <>
      <label className="relative block">
        <span className="sr-only">Cerca un paziente</span>
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 pt-0.5 text-grafite">
          <SearchIcon />
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nome, patologia, cooperativa…"
          enterKeyHint="search"
          className={`${inputBase} mt-0 h-12 pl-11`}
        />
      </label>

      {!q && (
        <div role="group" aria-label="Mostra" className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-primario-tenue/70 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
              className="min-h-11 rounded-lg text-[0.9375rem] text-grafite aria-pressed:bg-foglio aria-pressed:font-bold aria-pressed:text-inchiostro aria-pressed:shadow-sm"
            >
              {f.label} <span className="cifre">({counts[f.value]})</span>
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="mt-6 px-1 text-grafite">
          {q
            ? `Nessun paziente corrisponde a «${query.trim()}».`
            : status === "attivo"
              ? "Nessun paziente in trattamento."
              : "Nessun trattamento concluso."}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-foglio">
          {shown.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pazienti/${p.id}`}
                className="flex items-center gap-3 px-4 py-3.5 hover:bg-carta focus-visible:bg-carta"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {fullName(p)}
                    {p.status === "concluso" && (
                      <span className="ml-2 text-[0.8125rem] font-normal text-grafite">concluso</span>
                    )}
                  </p>
                  {p.condition && <p className="truncate text-grafite">{p.condition}</p>}
                  {p.cooperative && <p className="truncate text-[0.9375rem] text-grafite">{p.cooperative}</p>}
                  {p.status === "attivo" && (
                    <p className="cifre mt-0.5 text-[0.9375rem] text-primario">
                      {scheduleSummary(p.patient_slots)}
                    </p>
                  )}
                </div>
                <span className="text-grafite">
                  <ChevronIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
