/**
 * Le sedute non sono salvate una per una: nascono dai giorni fissi di ogni paziente.
 * La tabella `sessions` contiene solo le eccezioni (fatta, spostata, annullata, extra).
 * Questo file unisce le due cose e restituisce le sedute di un periodo.
 * È una funzione pura, senza database: si può riusare in Oggi e in Agenda.
 */

import { addDays, daysBetween, hhmm, weekdayOf } from "./dates";
import type { Patient, PatientSlot, SessionRow, SessionStatus } from "./types";

export type SchedulePatient = Pick<
  Patient,
  "id" | "first_name" | "last_name" | "phone" | "address" | "condition" | "start_date" | "end_date" | "status"
> & { patient_slots: Pick<PatientSlot, "weekday" | "start_time">[] };

export type SessionException = Pick<
  SessionRow,
  "id" | "patient_id" | "planned_date" | "planned_time" | "date" | "start_time" | "status"
>;

export type Occurrence = {
  /** Identifica la seduta anche quando non ha ancora una riga nel database. */
  key: string;
  patient: SchedulePatient;
  /** Riga di `sessions`, se esiste già un'eccezione. */
  sessionId: string | null;
  /** Quando la regola fissa la prevedeva (null per una seduta extra). */
  plannedDate: string | null;
  plannedTime: string | null; // "HH:MM"
  /** Quando si fa davvero. */
  date: string;
  time: string; // "HH:MM"
  status: SessionStatus;
  /** Spostata rispetto alla regola. */
  moved: boolean;
};

export const occurrenceKey = (patientId: string, plannedDate: string, plannedTime: string) =>
  `${patientId}|${plannedDate}|${plannedTime}`;

export function buildOccurrences(
  patients: SchedulePatient[],
  exceptions: SessionException[],
  from: string,
  to: string,
): Occurrence[] {
  const byId = new Map(patients.map((p) => [p.id, p]));
  const result = new Map<string, Occurrence>();
  const inRange = (d: string) => d >= from && d <= to;

  // 1. Le sedute previste dalla regola fissa (solo pazienti in trattamento, fra inizio e fine)
  const days = daysBetween(from, to);
  for (let i = 0; i <= days; i++) {
    const date = addDays(from, i);
    const weekday = weekdayOf(date);
    for (const p of patients) {
      if (p.status !== "attivo" || date < p.start_date) continue;
      if (p.end_date && date > p.end_date) continue;
      for (const slot of p.patient_slots) {
        if (slot.weekday !== weekday) continue;
        const time = hhmm(slot.start_time);
        const key = occurrenceKey(p.id, date, time);
        result.set(key, {
          key,
          patient: p,
          sessionId: null,
          plannedDate: date,
          plannedTime: time,
          date,
          time,
          status: "programmata",
          moved: false,
        });
      }
    }
  }

  // 2. Le eccezioni sostituiscono la seduta prevista, o se ne aggiungono di nuove
  for (const ex of exceptions) {
    const patient = byId.get(ex.patient_id);
    if (!patient) continue;
    const plannedTime = ex.planned_time ? hhmm(ex.planned_time) : null;
    if (ex.planned_date && plannedTime) {
      result.delete(occurrenceKey(ex.patient_id, ex.planned_date, plannedTime));
    }
    if (!inRange(ex.date)) continue; // spostata fuori dal periodo
    // Di un paziente concluso si tengono solo le sedute effettivamente fatte
    if (patient.status !== "attivo" && ex.status !== "fatta") continue;

    const time = hhmm(ex.start_time);
    result.set(`s:${ex.id}`, {
      key: ex.planned_date && plannedTime ? occurrenceKey(ex.patient_id, ex.planned_date, plannedTime) : `s:${ex.id}`,
      patient,
      sessionId: ex.id,
      plannedDate: ex.planned_date,
      plannedTime,
      date: ex.date,
      time,
      status: ex.status,
      moved: ex.planned_date !== null && (ex.planned_date !== ex.date || plannedTime !== time),
    });
  }

  return [...result.values()].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.time.localeCompare(b.time) ||
      a.patient.last_name.localeCompare(b.patient.last_name),
  );
}
