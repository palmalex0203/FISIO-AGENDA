import "server-only";
import { cache } from "react";
import { requireUser } from "./auth";
import { todayISO } from "./dates";
import { buildOccurrences, missingSessions, type SchedulePatient, type SessionException } from "./schedule";
import { buildSummary } from "./summary";
import { limitToRemaining, visitStats, type VisitStats } from "./visits";

const LOAD_ERROR = "Non riesco a caricare le sedute. Controlla la connessione e ricarica.";
/** Supabase restituisce al massimo 1000 righe per volta. */
const PAGE = 1000;

/** Pazienti con orari fissi e tutte le eccezioni: servono tutte per contare gli accessi. */
const loadSchedule = cache(async () => {
  const { supabase } = await requireUser();

  const loadExceptions = async () => {
    const rows: SessionException[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("sessions")
        .select("id, patient_id, planned_date, planned_time, date, start_time, status")
        .order("id")
        .range(rows.length, rows.length + PAGE - 1)
        .returns<SessionException[]>();
      if (error) return null;
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  };

  const [patients, exceptions] = await Promise.all([
    supabase
      .from("patients")
      .select(
        "id, first_name, last_name, phone, address, condition, start_date, end_date, status, total_visits, visits_before, cooperative, fiscal_code, patient_slots(weekday, start_time, valid_from, valid_to)",
      )
      .order("last_name")
      .returns<SchedulePatient[]>(),
    loadExceptions(),
  ]);

  if (patients.error || !exceptions) return null;
  return { patients: patients.data, exceptions };
});

/** Le sedute fra `from` e `to` (inclusi), gli accessi di ogni paziente e le sedute da recuperare. */
export async function getOccurrences(from: string, to: string) {
  const loaded = await loadSchedule();
  if (!loaded) return { occurrences: [], toRecover: [], stats: {}, error: LOAD_ERROR };

  const { patients, exceptions } = loaded;
  const today = todayISO();
  const limited = limitToRemaining(patients, exceptions, buildOccurrences(patients, exceptions, from, to), to, today);
  const stats: Record<string, VisitStats> = {};
  for (const p of patients) stats[p.id] = visitStats(p, exceptions, today);

  return {
    occurrences: limited.occurrences,
    toRecover: missingSessions(patients, limited.occurrences, from, to, limited.spare),
    stats,
    error: null,
  };
}

/** Gli accessi di tutti i pazienti in trattamento. */
export async function getVisits() {
  const loaded = await loadSchedule();
  if (!loaded) return { rows: [], error: LOAD_ERROR };
  const today = todayISO();
  return {
    rows: loaded.patients
      .filter((p) => p.status === "attivo")
      .map((patient) => ({ patient, stats: visitStats(patient, loaded.exceptions, today) })),
    error: null,
  };
}

/** Gli accessi fatti fra `from` e `to`, raggruppati per cooperativa. */
export async function getSummary(from: string, to: string) {
  const loaded = await loadSchedule();
  if (!loaded) return { groups: [], total: 0, error: LOAD_ERROR };
  return { ...buildSummary(loaded.patients, loaded.exceptions, from, to), error: null };
}

/** Gli accessi di un paziente, null se non si riescono a caricare. */
export async function getPatientVisits(patientId: string): Promise<VisitStats | null> {
  const loaded = await loadSchedule();
  const patient = loaded?.patients.find((p) => p.id === patientId);
  return loaded && patient ? visitStats(patient, loaded.exceptions, todayISO()) : null;
}
