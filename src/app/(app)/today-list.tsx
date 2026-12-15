"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { CheckIcon, NavigateIcon, PhoneIcon, PinIcon } from "@/components/icons";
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
      <div className="scheda px-5 py-8 text-center">
        <p className="text-lg font-bold">Nessuna seduta oggi</p>
        <p className="mt-1 text-grafite">
          Le prossime sono in{" "}
          <Link href="/agenda" className="font-bold text-primario underline underline-offset-4">
            Agenda
          </Link>
          .
        </p>
      </div>
    );
  }

  const active = shown.filter((o) => o.status !== "annullata");
  const done = active.filter((o) => o.status === "fatta").length;
  const next = shown.find((o) => o.status === "programmata");
  const rest = shown.filter((o) => o !== next);
  const percent = active.length ? Math.round((done / active.length) * 100) : 0;

  return (
    <>
      <div className="mb-5" aria-live="polite">
        <div className="flex items-baseline justify-between">
          <p className="font-bold">
            {done === active.length && active.length > 0
              ? "Giornata completata"
              : `${done} di ${active.length} ${active.length === 1 ? "seduta fatta" : "sedute fatte"}`}
          </p>
          <p className="cifre text-[0.9375rem] text-grafite">{percent}%</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-linea/70">
          <div className="h-full rounded-full bg-turchese transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      )}

      {next && (
        <NextCard o={next} visits={stats[next.patient.id]} today={today} onDone={() => change(next, "fatta")} />
      )}

      {rest.length > 0 && (
        <>
          <h2 className="mt-7 mb-2 px-1 text-[0.9375rem] font-bold text-grafite">
            {next ? "Il resto della giornata" : "Sedute di oggi"}
          </h2>
          <ol className="scheda divide-y divide-linea/70 overflow-hidden">
            {rest.map((o) => (
              <Row key={o.key} o={o} visits={stats[o.patient.id]} today={today} onChange={(s) => change(o, s)} />
            ))}
          </ol>
        </>
      )}
    </>
  );
}

function movedNote(o: Occurrence, today: string): string | null {
  if (!o.moved || !o.plannedDate || !o.plannedTime) return null;
  if (o.plannedDate === today) return `Spostata, era alle ${o.plannedTime}`;
  return `Spostata, era ${formatDateLong(o.plannedDate)} alle ${o.plannedTime}`;
}

function visitsLabel(v: VisitStats | undefined): string | null {
  if (!v || v.total === null) return null;
  return v.remaining === 0 ? `Accessi finiti (${v.done}/${v.total})` : `Accessi fatti ${v.done} di ${v.total}`;
}

/** La prossima seduta, in grande: tutto quello che serve per andarci e chiuderla. */
function NextCard({
  o,
  visits,
  today,
  onDone,
}: {
  o: Occurrence;
  visits: VisitStats | undefined;
  today: string;
  onDone: () => void;
}) {
  const note = movedNote(o, today);
  const v = visitsLabel(visits);
  const action =
    "tocco flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl font-bold";

  return (
    <section
      aria-label="Prossima seduta"
      className="overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-primario to-primario-scuro p-5 text-white shadow-[0_14px_30px_-14px_rgb(8_58_114/0.7)]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="rounded-full bg-white/15 px-3 py-1 text-[0.8125rem] font-bold tracking-wide uppercase">
          Prossima
        </p>
        <p className="cifre text-[2rem] leading-none font-bold">{o.time}</p>
      </div>

      <Link href={`/pazienti/${o.patient.id}`} className="mt-4 block">
        <span className="block text-[1.5rem] leading-tight font-bold">{fullName(o.patient)}</span>
        {o.patient.condition && (
          <span className="mt-1 line-clamp-2 block text-white/80">{o.patient.condition}</span>
        )}
      </Link>
      {(v || note) && (
        <p className="mt-2 text-[0.9375rem] text-white/80">
          {[v, note].filter(Boolean).join(" · ")}
        </p>
      )}
      {o.patient.address && (
        <p className="mt-3 flex items-start gap-2 text-white/90">
          <PinIcon />
          {o.patient.address}
        </p>
      )}

      <div className="mt-5 flex gap-2">
        {o.patient.address && (
          <a href={mapsHref(o.patient.address)} target="_blank" rel="noopener noreferrer" className={`${action} bg-white/15 hover:bg-white/25`}>
            <NavigateIcon />
            Naviga
          </a>
        )}
        {o.patient.phone && (
          <a href={phoneHref(o.patient.phone)} className={`${action} bg-white/15 hover:bg-white/25`}>
            <PhoneIcon />
            Chiama
          </a>
        )}
      </div>
      <button type="button" onClick={onDone} className={`${action} mt-2 w-full bg-white text-lg text-primario-scuro hover:bg-primario-tenue`}>
        <CheckIcon />
        Segna come fatta
      </button>
    </section>
  );
}

/** Una seduta in elenco: orario, nome e un cerchio da toccare per segnarla fatta. */
function Row({
  o,
  visits,
  today,
  onChange,
}: {
  o: Occurrence;
  visits: VisitStats | undefined;
  today: string;
  onChange: (status: SessionStatus) => void;
}) {
  const done = o.status === "fatta";
  const cancelled = o.status === "annullata";
  const note = movedNote(o, today);
  const v = visitsLabel(visits);

  return (
    <li className={`flex items-center gap-3 py-3 pr-3 pl-4 ${done || cancelled ? "bg-carta/60" : ""}`}>
      <p className={`cifre w-14 shrink-0 text-lg font-bold ${done || cancelled ? "text-grafite" : ""} ${cancelled ? "line-through" : ""}`}>
        {o.time}
      </p>
      <Link href={`/pazienti/${o.patient.id}`} className="min-w-0 flex-1 py-1">
        <span className={`block truncate font-bold ${done || cancelled ? "text-grafite" : ""}`}>{fullName(o.patient)}</span>
        <span className="block truncate text-[0.875rem] text-grafite">
          {cancelled ? "Annullata" : done ? "Fatta" : note ?? o.patient.address ?? v ?? o.patient.condition ?? ""}
        </span>
      </Link>
      {!cancelled && (
        <button
          type="button"
          onClick={() => onChange(done ? "programmata" : "fatta")}
          aria-label={done ? `Segna ${fullName(o.patient)} come da fare` : `Segna ${fullName(o.patient)} come fatta`}
          aria-pressed={done}
          className={`tocco flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${
            done ? "border-turchese bg-turchese text-white" : "border-linea text-transparent hover:border-turchese hover:text-turchese/50"
          }`}
        >
          <CheckIcon />
        </button>
      )}
    </li>
  );
}
