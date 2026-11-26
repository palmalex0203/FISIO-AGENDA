"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CheckIcon, ChevronIcon } from "@/components/icons";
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

export function AgendaWeek({
  monday,
  today,
  occurrences,
}: {
  monday: string;
  today: string;
  occurrences: Occurrence[];
}) {
  // Una sola seduta aperta alla volta
  const [openKey, setOpenKey] = useState<string | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  return (
    <div className="space-y-6">
      {days.map((day) => {
        const list = occurrences.filter((o) => o.date === day);
        const isToday = day === today;
        return (
          <section key={day} aria-labelledby={`day-${day}`}>
            <h2
              id={`day-${day}`}
              className={`mb-2 flex items-baseline gap-2 px-1 first-letter:uppercase ${isToday ? "text-eucalipto" : ""}`}
            >
              <span className="font-bold first-letter:uppercase">{formatDateLong(day)}</span>
              {isToday && <span className="text-[0.875rem] font-bold">oggi</span>}
            </h2>
            {list.length === 0 ? (
              <p className="px-1 text-[0.9375rem] text-grafite">Nessuna seduta</p>
            ) : (
              <ul
                className={`divide-y divide-linea overflow-hidden rounded-2xl border bg-foglio ${
                  isToday ? "border-eucalipto" : "border-linea"
                }`}
              >
                {list.map((o) => (
                  <AgendaItem
                    key={o.key}
                    o={o}
                    open={openKey === o.key}
                    onToggle={() => setOpenKey(openKey === o.key ? null : o.key)}
                    onDone={() => setOpenKey(null)}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function statusLabel(o: Occurrence): { text: string; className: string } | null {
  if (o.status === "annullata") return { text: "Annullata", className: "text-grafite" };
  if (o.status === "fatta") return { text: "Fatta", className: "text-eucalipto" };
  if (o.moved) return { text: "Spostata", className: "text-ambra" };
  return null;
}

function AgendaItem({
  o,
  open,
  onToggle,
  onDone,
}: {
  o: Occurrence;
  open: boolean;
  onToggle: () => void;
  onDone: () => void;
}) {
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState(o.date);
  const [time, setTime] = useState(o.time);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const label = statusLabel(o);
  const cancelled = o.status === "annullata";
  const panelId = `panel-${o.key}`;

  function run(action: () => Promise<{ error?: string }>) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
      else {
        setMoving(false);
        onDone();
      }
    });
  }

  const setStatus = (status: SessionStatus) => run(() => setSessionStatus(refOf(o), status));

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          onToggle();
          setMoving(false);
          setError(undefined);
        }}
        className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-carta"
      >
        <span className={`cifre w-14 shrink-0 text-lg font-bold ${cancelled ? "text-grafite line-through" : ""}`}>
          {o.time}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-bold ${cancelled ? "text-grafite" : ""}`}>{fullName(o.patient)}</span>
          {label && <span className={`block text-[0.875rem] font-bold ${label.className}`}>{label.text}</span>}
        </span>
        <span className={`text-grafite transition-transform ${open ? "rotate-90" : ""}`}>
          <ChevronIcon />
        </span>
      </button>

      {open && (
        <div id={panelId} className="border-t border-linea bg-carta px-4 pt-3 pb-4">
          {o.moved && o.plannedDate && o.plannedTime && (
            <p className="mb-3 text-[0.9375rem] text-grafite">
              Prevista {formatDateLong(o.plannedDate)} alle {o.plannedTime}
            </p>
          )}

          {error && (
            <p role="alert" className="mb-3 rounded-xl bg-errore/10 px-3 py-2 text-errore">
              {error}
            </p>
          )}

          {moving ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(() => moveSession(refOf(o), date, time));
              }}
            >
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <label className="block">
                  <span className="font-bold">Giorno</span>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`${inputBase} h-12`} />
                </label>
                <label className="block">
                  <span className="font-bold">Ora</span>
                  <input
                    type="time"
                    required
                    step={300}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={`${inputBase} cifre h-12 w-32`}
                  />
                </label>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMoving(false)}
                  className="min-h-12 rounded-xl border border-linea bg-foglio font-bold"
                >
                  Indietro
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="min-h-12 rounded-xl bg-eucalipto font-bold text-white disabled:opacity-60"
                >
                  {pending ? "Salvataggio…" : "Sposta seduta"}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {cancelled ? (
                <button type="button" disabled={pending} onClick={() => setStatus("programmata")} className={panelBtn}>
                  Ripristina seduta
                </button>
              ) : (
                <>
                  {o.status === "fatta" ? (
                    <button type="button" disabled={pending} onClick={() => setStatus("programmata")} className={panelBtn}>
                      Segna come da fare
                    </button>
                  ) : (
                    <button type="button" disabled={pending} onClick={() => setStatus("fatta")} className={panelBtn}>
                      <CheckIcon />
                      Fatta
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setDate(o.date);
                      setTime(o.time);
                      setMoving(true);
                    }}
                    className={panelBtn}
                  >
                    Sposta
                  </button>
                  {o.status !== "fatta" && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setStatus("annullata")}
                      className={`${panelBtn} col-span-2 text-errore`}
                    >
                      Annulla seduta
                    </button>
                  )}
                </>
              )}
              <Link
                href={`/pazienti/${o.patient.id}`}
                className="col-span-2 flex min-h-11 items-center justify-center text-eucalipto underline underline-offset-4"
              >
                Apri la scheda di {o.patient.first_name}
              </Link>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

const panelBtn =
  "flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-linea bg-foglio px-3 font-bold " +
  "transition-colors hover:border-eucalipto disabled:opacity-60";
