import "server-only";
import { requireUser } from "./auth";
import { buildOccurrences, type SchedulePatient, type SessionException } from "./schedule";

/** Le sedute fra `from` e `to` (inclusi), con pazienti ed eccezioni già unite. */
export async function getOccurrences(from: string, to: string) {
  const { supabase } = await requireUser();

  const [patients, exceptions] = await Promise.all([
    supabase
      .from("patients")
      .select("id, first_name, last_name, phone, address, condition, start_date, end_date, status, patient_slots(weekday, start_time)")
      .returns<SchedulePatient[]>(),
    supabase
      .from("sessions")
      .select("id, patient_id, planned_date, planned_time, date, start_time, status")
      // sia le sedute previste nel periodo (anche se spostate altrove) sia quelle spostate dentro
      .or(`and(planned_date.gte.${from},planned_date.lte.${to}),and(date.gte.${from},date.lte.${to})`)
      .returns<SessionException[]>(),
  ]);

  if (patients.error || exceptions.error) {
    return {
      occurrences: [],
      patients: [],
      error: "Non riesco a caricare le sedute. Controlla la connessione e ricarica.",
    };
  }

  return {
    occurrences: buildOccurrences(patients.data, exceptions.data, from, to),
    patients: patients.data,
    error: null,
  };
}
