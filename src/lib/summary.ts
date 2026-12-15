/**
 * Riepilogo degli accessi fatti in un periodo (settimana o mese), per cooperativa.
 * Conta solo le sedute segnate come fatte, nel giorno in cui sono state fatte.
 * Funzione pura, senza database.
 */

import type { SchedulePatient, SessionException } from "./schedule";

export const NO_COOP = "Senza cooperativa";

export type SummaryPatient = {
  patient: SchedulePatient;
  /** Giorni degli accessi fatti, in ordine. Due accessi lo stesso giorno compaiono due volte. */
  dates: string[];
};

export type SummaryGroup = { cooperative: string; patients: SummaryPatient[]; total: number };

export function buildSummary(
  patients: SchedulePatient[],
  exceptions: SessionException[],
  from: string,
  to: string,
): { groups: SummaryGroup[]; total: number } {
  const byPatient = new Map<string, string[]>();
  for (const e of exceptions) {
    if (e.status !== "fatta" || e.date < from || e.date > to) continue;
    byPatient.set(e.patient_id, [...(byPatient.get(e.patient_id) ?? []), e.date]);
  }

  const groups = new Map<string, SummaryPatient[]>();
  for (const patient of patients) {
    const dates = byPatient.get(patient.id);
    if (!dates) continue;
    const coop = patient.cooperative ?? NO_COOP;
    groups.set(coop, [...(groups.get(coop) ?? []), { patient, dates: dates.sort() }]);
  }

  const list = [...groups.entries()]
    .sort(([a], [b]) => (a === NO_COOP ? 1 : b === NO_COOP ? -1 : a.localeCompare(b, "it")))
    .map(([cooperative, ps]) => ({
      cooperative,
      patients: ps.sort(
        (a, b) =>
          a.patient.last_name.localeCompare(b.patient.last_name, "it") ||
          a.patient.first_name.localeCompare(b.patient.first_name, "it"),
      ),
      total: ps.reduce((n, p) => n + p.dates.length, 0),
    }));

  return { groups: list, total: list.reduce((n, g) => n + g.total, 0) };
}
