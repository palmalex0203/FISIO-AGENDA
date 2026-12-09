/**
 * Accessi: quanti ne autorizza il PAI, quanti sono fatti, quanti restano.
 * Il conteggio nasce dalle sedute segnate come fatte: non c'è un numero da tenere aggiornato a mano.
 * Funzioni pure, senza database.
 */

import { addDays } from "./dates";
import { buildOccurrences, type Occurrence, type SchedulePatient, type SessionException } from "./schedule";

export type VisitStats = {
  /** Accessi autorizzati, null se non indicati. */
  total: number | null;
  done: number;
  /** Accessi ancora da fare, null se il totale non è indicato. */
  remaining: number | null;
  /** Sedute dei giorni scorsi mai segnate come fatte o annullate. */
  unmarked: number;
  /** Giorno dell'ultimo accesso con gli orari attuali. */
  finishDate: string | null;
  /** Accessi che non entrano nelle sedute in programma prima della fine del trattamento. */
  shortfall: number;
};

/** Senza data di fine si guarda avanti al massimo di questi giorni. */
const HORIZON_DAYS = 400;

/**
 * Un nuovo ciclo inizia con una nuova data di inizio: le sedute fatte prima non contano più.
 * Conta però una seduta del ciclo anticipata a prima dell'inizio (prevista dopo, fatta prima).
 */
function doneVisits(p: SchedulePatient, exceptions: SessionException[]): number {
  const inCycle = (e: SessionException) =>
    e.date >= p.start_date || (e.planned_date !== null && e.planned_date >= p.start_date);
  return (
    p.visits_before +
    exceptions.filter((e) => e.patient_id === p.id && e.status === "fatta" && inCycle(e)).length
  );
}

export function remainingVisits(p: SchedulePatient, exceptions: SessionException[]): number | null {
  return p.total_visits === null ? null : Math.max(0, p.total_visits - doneVisits(p, exceptions));
}

export function visitStats(p: SchedulePatient, exceptions: SessionException[], today: string): VisitStats {
  const remaining = remainingVisits(p, exceptions);
  const toDo = (from: string, to: string) =>
    buildOccurrences([p], exceptions, from, to).filter((o) => o.status === "programmata");

  const upcoming = toDo(today, p.end_date ?? addDays(today, HORIZON_DAYS));
  return {
    total: p.total_visits,
    done: doneVisits(p, exceptions),
    remaining,
    unmarked: toDo(p.start_date, addDays(today, -1)).length,
    finishDate: remaining ? (upcoming[remaining - 1]?.date ?? null) : null,
    shortfall: remaining && p.end_date ? Math.max(0, remaining - upcoming.length) : 0,
  };
}

/**
 * Finiti gli accessi, le sedute fisse non compaiono più: di quelle da oggi in poi si tengono
 * solo le prime `remaining`. Le sedute spostate a mano restano sempre visibili.
 * Restituisce anche quanti accessi avanzano dopo `to`: se zero non c'è niente da recuperare.
 */
export function limitToRemaining(
  patients: SchedulePatient[],
  exceptions: SessionException[],
  occurrences: Occurrence[],
  to: string,
  today: string,
): { occurrences: Occurrence[]; spare: Map<string, number> } {
  const hidden = new Set<string>();
  const spare = new Map<string, number>();

  for (const p of patients) {
    const remaining = remainingVisits(p, exceptions);
    if (remaining === null) continue;
    let left = remaining;
    for (const o of buildOccurrences([p], exceptions, today, to)) {
      if (o.status !== "programmata") continue;
      if (left > 0) left--;
      else if (o.sessionId === null) hidden.add(o.key);
    }
    spare.set(p.id, left);
  }

  return { occurrences: occurrences.filter((o) => o.sessionId !== null || !hidden.has(o.key)), spare };
}
