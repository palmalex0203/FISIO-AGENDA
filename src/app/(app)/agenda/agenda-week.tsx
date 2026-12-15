"use client";

import Link from "next/link";
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { CheckIcon } from "@/components/icons";
import { inputBase } from "@/components/ui";
import { addDays, formatDateLong } from "@/lib/dates";
import { fullName } from "@/lib/format";
import type { Occurrence } from "@/lib/schedule";
import type { SessionStatus } from "@/lib/types";
import { moveSession, setSessionStatus, type SessionRef } from "../session-actions";

const refOf = (o: Occurrence): SessionRef => ({
  sessionId: o.sessionId,
  patientId: o.patient.id,
  plannedDate: o.plannedDate,
  plannedTime: o.plannedTime,
});

const SHORT_DAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

type Change = { key: string; status?: SessionStatus; date?: string; time?: string };

export function AgendaWeek({
  monday,
  today,
  occurrences,
}: {
  monday: string;
  today: string;
  occurrences: Occurrence[];
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  // Si apre su oggi se è in questa settimana, altrimenti sul primo giorno con sedute
  const [day, setDay] = useState(() =>
    days.includes(today) ? today : (days.find((d) => occurrences.some((o) => o.date === d)) ?? monday),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  // Ogni modifica si vede subito; se il salvataggio fallisce torna com'era
  const [shown, apply] = useOptimistic(occurrences, (state, c: Change) =>
    state
      .map((o) => (o.key === c.key ? { ...o, ...c, moved: c.date !== undefined ? true : o.moved } : o))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
  );

  function save(change: Change, action: () => Promise<{ error?: string }>) {
    setError(undefined);
    setSelected(null);
    startTransition(async () => {
      apply(change);
      const result = await action();
      if (result.error) setError(result.error);
    });
  }

  const list = shown.filter((o) => o.date === day);
  const current = shown.find((o) => o.key === selected) ?? null;

  return (
    <>
      <div role="tablist" aria-label="Giorni della settimana" className="mb-5 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const count = shown.filter((o) => o.date === d && o.status !== "annullata").length;
          const active = d === day;
          const isToday = d === today;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`${formatDateLong(d)}, ${count === 1 ? "1 seduta" : `${count} sedute`}`}
              onClick={() => setDay(d)}
              className={`tocco flex min-h-[4.5rem] flex-col items-center justify-center rounded-2xl ${
                active
                  ? "bg-primario text-white shadow-[0_8px_18px_-10px_rgb(8_58_114/0.8)]"
                  : isToday
                    ? "bg-foglio text-primario ring-2 ring-primario"
                    : "bg-foglio text-inchiostro"
              }`}
            >
              <span className={`text-[0.75rem] font-bold ${active ? "text-white/80" : "text-grafite"}`}>{SHORT_DAYS[i]}</span>
              <span className="cifre text-lg leading-tight font-bold">{Number(d.slice(8))}</span>
              <span className={`cifre text-[0.75rem] ${active ? "text-white/80" : count ? "text-grafite" : "text-transparent"}`}>
                {count || "·"}
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="mb-2 flex items-baseline justify-between px-1">
        <span className="font-bold first-letter:uppercase">{formatDateLong(day)}</span>
        {day === today && <span className="text-[0.875rem] font-bold text-primario">Oggi</span>}
      </h2>

      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      )}

      {list.length === 0 ? (
        <p className="scheda px-5 py-6 text-center text-grafite">Nessuna seduta</p>
      ) : (
        <ul className="scheda divide-y divide-linea/70 overflow-hidden">
          {list.map((o) => (
            <li key={o.key} className="flex items-center pr-3">
              <button
                type="button"
                onClick={() => setSelected(o.key)}
                className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left"
              >
                <span
                  className={`cifre w-14 shrink-0 text-lg font-bold ${
                    o.status === "annullata" ? "text-grafite line-through" : o.status === "fatta" ? "text-grafite" : ""
                  }`}
                >
                  {o.time}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate font-bold ${o.status !== "programmata" ? "text-grafite" : ""}`}>
                    {fullName(o.patient)}
                  </span>
                  <StatusLine o={o} />
                </span>
              </button>
              {o.status === "annullata" ? (
                <span className="h-12 w-12 shrink-0 rounded-full border-2 border-dashed border-linea" aria-hidden />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const status = o.status === "fatta" ? "programmata" : "fatta";
                    save({ key: o.key, status }, () => setSessionStatus(refOf(o), status));
                  }}
                  aria-label={o.status === "fatta" ? `Segna ${fullName(o.patient)} come da fare` : `Segna ${fullName(o.patient)} come fatta`}
                  aria-pressed={o.status === "fatta"}
                  className={`tocco flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${
                    o.status === "fatta"
                      ? "border-turchese bg-turchese text-white"
                      : "border-linea text-transparent hover:border-turchese hover:text-turchese/50"
                  }`}
                >
                  <CheckIcon />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <SessionSheet
        o={current}
        onClose={() => setSelected(null)}
        onStatus={(o, status) => save({ key: o.key, status }, () => setSessionStatus(refOf(o), status))}
        onMove={(o, date, time) =>
          // Spostare una seduta annullata vuol dire recuperarla: torna da fare nel nuovo giorno
          save({ key: o.key, date, time, status: "programmata" }, () => moveSession(refOf(o), date, time))
        }
      />
    </>
  );
}

function StatusLine({ o }: { o: Occurrence }) {
  if (o.status === "annullata") return <span className="block text-[0.875rem] text-grafite">Annullata</span>;
  if (o.status === "fatta") return <span className="block text-[0.875rem] font-bold text-turchese">Fatta</span>;
  if (o.moved) return <span className="block text-[0.875rem] font-bold text-ambra">Spostata</span>;
  return o.patient.address ? <span className="block truncate text-[0.875rem] text-grafite">{o.patient.address}</span> : null;
}

/** Pannello dal basso con le azioni sulla seduta scelta. */
function SessionSheet({
  o,
  onClose,
  onStatus,
  onMove,
}: {
  o: Occurrence | null;
  onClose: () => void;
  onStatus: (o: Occurrence, status: SessionStatus) => void;
  onMove: (o: Occurrence, date: string, time: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (o && !dialog.open) {
      setMoving(false);
      setDate(o.date);
      setTime(o.time);
      dialog.showModal();
    } else if (!o && dialog.open) dialog.close();
  }, [o]);

  const btn = "tocco flex min-h-14 items-center justify-center gap-2 rounded-2xl text-lg font-bold";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // tocco fuori dal pannello
      }}
      aria-label={o ? `Seduta di ${fullName(o.patient)}` : "Seduta"}
      className="pannello fixed inset-x-0 top-auto bottom-0 m-0 mx-auto w-full max-w-xl rounded-t-[1.75rem] bg-foglio p-0 text-inchiostro"
    >
      {o && (
        <div className="px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-linea" aria-hidden />
          <p className="text-[0.9375rem] font-bold text-grafite first-letter:uppercase">
            {formatDateLong(o.date)} · <span className="cifre">{o.time}</span>
          </p>
          <h2 className="text-[1.5rem] leading-tight font-bold">{fullName(o.patient)}</h2>
          {o.patient.condition && <p className="mt-0.5 line-clamp-2 text-grafite">{o.patient.condition}</p>}
          {o.moved && o.plannedDate && o.plannedTime && (
            <p className="mt-2 text-[0.9375rem] text-ambra">
              Prevista {formatDateLong(o.plannedDate)} alle {o.plannedTime}
            </p>
          )}

          {moving ? (
            <form
              className="mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                onMove(o, date, time);
              }}
            >
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <label className="block">
                  <span className="font-bold">Giorno</span>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`${inputBase} h-14`} />
                </label>
                <label className="block">
                  <span className="font-bold">Ora</span>
                  <input
                    type="time"
                    required
                    step={300}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={`${inputBase} cifre h-14 w-32!`}
                  />
                </label>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setMoving(false)} className={`${btn} bg-carta`}>
                  Indietro
                </button>
                <button type="submit" className={`${btn} bg-primario text-white`}>
                  Sposta
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2">
              {o.status === "annullata" ? (
                <>
                  <button type="button" onClick={() => setMoving(true)} className={`${btn} col-span-2 bg-primario text-white`}>
                    Recupera in un altro giorno
                  </button>
                  <button type="button" onClick={() => onStatus(o, "programmata")} className={`${btn} col-span-2 bg-carta`}>
                    Ripristina com&apos;era
                  </button>
                </>
              ) : o.status === "fatta" ? (
                <button type="button" onClick={() => onStatus(o, "programmata")} className={`${btn} col-span-2 bg-carta`}>
                  Segna come da fare
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => onStatus(o, "fatta")} className={`${btn} col-span-2 bg-turchese text-white`}>
                    <CheckIcon />
                    Segna come fatta
                  </button>
                  <button type="button" onClick={() => setMoving(true)} className={`${btn} bg-primario-tenue text-primario-scuro`}>
                    Sposta
                  </button>
                  <button type="button" onClick={() => onStatus(o, "annullata")} className={`${btn} bg-errore/10 text-errore`}>
                    Annulla
                  </button>
                </>
              )}
              <Link href={`/pazienti/${o.patient.id}`} className={`${btn} col-span-2 text-primario underline underline-offset-4`}>
                Apri la scheda
              </Link>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
