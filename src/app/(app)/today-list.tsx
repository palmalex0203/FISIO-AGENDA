"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { CheckIcon, PinIcon, SmallPhoneIcon } from "@/components/icons";
import { formatDateLong } from "@/lib/dates";
import { fullName, mapsHref, phoneHref } from "@/lib/format";
import type { Occurrence } from "@/lib/schedule";
import type { SessionStatus } from "@/lib/types";
import type { VisitStats } from "@/lib/visits";
import { setSessionStatus } from "./session-actions";

type Change = { key: string; status: SessionStatus };

export function TodayList({
  occurrences,
  stats,
  today,
}: {
  occurrences: Occurrence[];
  stats: Record<string, VisitStats>;
  today: string;
}) {
  const [error, setError] = useState<string>();
  // Il tocco si vede subito; se il salvataggio fallisce lo stato torna com'era
  const [shown, applyChange] = useOptimistic(occurrences, (state, change: Change) =>
    state.map((o) => (o.key === change.key ? { ...o, status: change.status } : o)),
  );

  function change(o: Occurrence, status: SessionStatus) {
    setError(undefined);
    startTransition(async () => {
      applyChange({ key: o.key, status });
      const result = await setSessionStatus(
        { sessionId: o.sessionId, patientId: o.patient.id, plannedDate: o.plannedDate, plannedTime: o.plannedTime },
        status,
      );
      if (result.error) setError(result.error);
    });
  }

  if (shown.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-linea bg-foglio px-4 py-6 text-grafite">
        Nessuna seduta oggi. Le sedute dei prossimi giorni sono in{" "}
        <Link href="/agenda" className="text-primario underline underline-offset-4">
          Agenda
        </Link>
        .
      </p>
    );
  }

  const active = shown.filter((o) => o.status !== "annullata");
  const done = active.filter((o) => o.status === "fatta").length;
  const nextKey = shown.find((o) => o.status === "programmata")?.key;

  return (
    <>
      <p className="-mt-3 mb-5 text-grafite" aria-live="polite">
        {active.length === 1 ? "1 seduta" : `${active.length} sedute`}
        {done > 0 && (done === active.length ? ", tutte fatte" : `, ${done} ${done === 1 ? "fatta" : "fatte"}`)}
      </p>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      )}

      <ol className="space-y-3">
        {shown.map((o) => (
          <SessionCard
            key={o.key}
            o={o}
            visits={stats[o.patient.id]}
            today={today}
            isNext={o.key === nextKey}
            onChange={(status) => change(o, status)}
          />
        ))}
      </ol>
    </>
  );
}

function movedNote(o: Occurrence, today: string): string | null {
  if (!o.moved || !o.plannedDate || !o.plannedTime) return null;
  if (o.plannedDate === today) return `Spostata: era alle ${o.plannedTime}`;
  return `Spostata: era ${formatDateLong(o.plannedDate)} alle ${o.plannedTime}`;
}

function SessionCard({
  o,
  visits,
  today,
  isNext,
  onChange,
}: {
  o: Occurrence;
  visits: VisitStats | undefined;
  today: string;
  isNext: boolean;
  onChange: (status: SessionStatus) => void;
}) {
  const done = o.status === "fatta";
  const cancelled = o.status === "annullata";
  const note = movedNote(o, today);

  return (
    <li
      className={`flex gap-4 rounded-2xl border p-4 ${
        isNext
          ? "border-primario bg-foglio shadow-[0_0_0_1px_var(--primario)]"
          : done || cancelled
            ? "border-linea bg-carta"
            : "border-linea bg-foglio"
      }`}
    >
      <div className="w-16 shrink-0">
        <p
          className={`cifre text-[1.625rem] leading-none font-bold ${
            cancelled ? "text-grafite line-through" : done ? "text-grafite" : "text-inchiostro"
          }`}
        >
          {o.time}
        </p>
        {isNext && <p className="mt-1.5 text-[0.8125rem] font-bold text-primario">Prossima</p>}
      </div>

      <div className="min-w-0 flex-1">
        <Link
          href={`/pazienti/${o.patient.id}`}
          className={`text-lg leading-snug font-bold underline-offset-4 hover:underline ${done || cancelled ? "text-grafite" : ""}`}
        >
          {fullName(o.patient)}
        </Link>
        {o.patient.condition && <p className="text-grafite">{o.patient.condition}</p>}
        {visits && visits.total !== null && (
          <p className="cifre text-[0.9375rem] text-grafite">
            Accessi fatti: {visits.done} di {visits.total}
            {visits.remaining === 0 && <span className="font-bold text-ambra">, finiti</span>}
          </p>
        )}
        {note && <p className="mt-0.5 text-[0.9375rem] text-ambra">{note}</p>}

        {cancelled ? (
          <p className="mt-2 text-grafite">Annullata</p>
        ) : done ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-3">
            <p className="flex items-center gap-1.5 font-bold text-turchese">
              <CheckIcon />
              Fatta
            </p>
            <button
              type="button"
              onClick={() => onChange("programmata")}
              className="min-h-11 text-grafite underline underline-offset-4 hover:text-inchiostro"
            >
              Segna come da fare
            </button>
          </div>
        ) : (
          <>
            <div className="mt-2 space-y-0.5">
              {o.patient.address && (
                <a
                  href={mapsHref(o.patient.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-ml-0.5 flex min-h-11 items-center gap-2 text-primario"
                >
                  <PinIcon />
                  <span className="underline underline-offset-4">{o.patient.address}</span>
                </a>
              )}
              {o.patient.phone && (
                <a href={phoneHref(o.patient.phone)} className="-ml-0.5 flex min-h-11 items-center gap-2 text-primario">
                  <SmallPhoneIcon />
                  <span className="cifre underline underline-offset-4">{o.patient.phone}</span>
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => onChange("fatta")}
              className={`mt-3 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl text-lg font-bold transition-colors ${
                isNext
                  ? "bg-primario text-white hover:bg-primario-scuro"
                  : "bg-primario-tenue text-primario-scuro hover:bg-[#d0dff0]"
              }`}
            >
              <CheckIcon />
              Segna come fatta
            </button>
          </>
        )}
      </div>
    </li>
  );
}
