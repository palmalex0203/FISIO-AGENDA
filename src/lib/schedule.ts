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
  | "total_visits" | "visits_before" | "cooperative" | "fiscal_code"
> & { patient_slots: Pick<PatientSlot, "weekday" | "start_time" | "valid_from" | "valid_to">[] };

type Slot = SchedulePatient["patient_slots"][number];

/**
 * Gli orari fissi validi in quella data, nel giorno giusto della settimana.
 * Un orario cambiato vale solo da quando è stato cambiato: le settimane passate restano come erano.
 */
function slotsOn(p: SchedulePatient, date: string, weekday: number): Slot[] {
  return p.patient_slots.filter(
    (s) =>
      s.weekday === weekday &&
      (s.valid_from === null || date >= s.valid_from) &&
      (s.valid_to === null || date <= s.valid_to),
  );
}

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

/** Il paziente ha una seduta fissa prevista in quella data? (attivo, fra inizio e fine, giorno giusto) */
function plannedSlotsOn(p: SchedulePatient, date: string): number {
  if (p.status !== "attivo" || date < p.start_date) return 0;
  if (p.end_date && date > p.end_date) return 0;
  return slotsOn(p, date, weekdayOf(date)).length;
}

export type MissingSessions = { patient: SchedulePatient; missing: number };

/**
 * Regola degli accessi settimanali: ogni settimana un paziente deve fare tante sedute
 * quante ne prevedono i suoi giorni fissi. Restituisce chi, nel periodo, ne ha meno
 * (per sedute annullate o spostate fuori dalla settimana): sono quelle da recuperare.
 * `spare`: accessi ancora liberi per paziente; se sono finiti non c'è niente da recuperare.
 */
export function missingSessions(
  patients: SchedulePatient[],
  occurrences: Occurrence[],
  from: string,
  to: string,
  spare: Map<string, number>,
): MissingSessions[] {
  const days = daysBetween(from, to);
  const result: MissingSessions[] = [];
  for (const p of patients) {
    let expected = 0;
    for (let i = 0; i <= days; i++) expected += plannedSlotsOn(p, addDays(from, i));
    if (expected === 0) continue;
    const held = occurrences.filter(
      (o) => o.patient.id === p.id && o.status !== "annullata" && o.date >= from && o.date <= to,
    ).length;
    const missing = Math.min(expected - held, spare.get(p.id) ?? Infinity);
    if (missing > 0) result.push({ patient: p, missing });
  }
  return result.sort((a, b) => a.patient.last_name.localeCompare(b.patient.last_name));
}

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
      if (plannedSlotsOn(p, date) === 0) continue;
      for (const slot of slotsOn(p, date, weekday)) {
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
