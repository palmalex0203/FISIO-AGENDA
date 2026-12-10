/** Righe delle tabelle Supabase, come arrivano dalle query. */

export type PatientStatus = "attivo" | "concluso";
export type SessionStatus = "programmata" | "fatta" | "annullata";

/** 1 = lunedì … 7 = domenica (come in ISO 8601). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Patient {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  address: string | null;
  condition: string | null;
  notes: string | null;
  start_date: string; // "YYYY-MM-DD"
  end_date: string | null; // fine trattamento: dopo questa data niente sedute fisse
  next_checkup: string | null; // "YYYY-MM-DD"
  total_visits: number | null; // accessi autorizzati dal PAI
  visits_before: number; // accessi già fatti prima di usare l'app
  cooperative: string | null; // cooperativa per cui si segue il paziente
  fiscal_code: string | null; // codice fiscale, 16 caratteri maiuscoli
  birth_date: string | null; // "YYYY-MM-DD"
  status: PatientStatus;
  created_at: string;
  updated_at: string;
}

export interface PatientSlot {
  id: string;
  user_id: string;
  patient_id: string;
  weekday: Weekday;
  start_time: string; // "HH:MM:SS"
  /** Da quando vale l'orario (null = dall'inizio del trattamento). */
  valid_from: string | null;
  /** Fino a quando vale (null = è l'orario attuale). */
  valid_to: string | null;
}

/** Paziente con i soli orari attuali (quelli con valid_to vuoto). */
export type PatientWithSlots = Patient & {
  patient_slots: Pick<PatientSlot, "weekday" | "start_time">[];
};

export interface SessionRow {
  id: string;
  user_id: string;
  patient_id: string;
  planned_date: string | null;
  planned_time: string | null;
  date: string;
  start_time: string;
  status: SessionStatus;
  created_at: string;
  updated_at: string;
}
