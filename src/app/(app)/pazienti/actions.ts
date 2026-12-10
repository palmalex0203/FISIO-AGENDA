"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isISODate, todayISO } from "@/lib/dates";
import { cleanFiscalCode, isValidFiscalCode } from "@/lib/fiscal-code";

export type PatientField =
  | "first_name"
  | "last_name"
  | "fiscal_code"
  | "birth_date"
  | "phone"
  | "start_date"
  | "end_date"
  | "next_checkup"
  | "total_visits"
  | "visits_before"
  | "slots";

export type PatientFormState = {
  error?: string;
  fieldErrors?: Partial<Record<PatientField, string>>;
};

type Slot = { weekday: number; start_time: string };

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function parseSlots(raw: string): Slot[] | null {
  try {
    const value: unknown = JSON.parse(raw || "[]");
    if (!Array.isArray(value)) return null;
    const slots = value.map((s) => ({
      weekday: Number((s as Slot).weekday),
      start_time: String((s as Slot).start_time),
    }));
    const valid = slots.every(
      (s) => Number.isInteger(s.weekday) && s.weekday >= 1 && s.weekday <= 7 && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.start_time),
    );
    const uniqueDays = new Set(slots.map((s) => s.weekday)).size === slots.length;
    return valid && uniqueDays ? slots : null;
  } catch {
    return null;
  }
}

/** Crea (id vuoto) o aggiorna un paziente con i suoi orari fissi, poi apre la sua scheda. */
export async function savePatient(
  patientId: string | null,
  _prev: PatientFormState,
  formData: FormData,
): Promise<PatientFormState> {
  const { supabase } = await requireUser();

  const data = {
    first_name: text(formData, "first_name"),
    last_name: text(formData, "last_name"),
    phone: text(formData, "phone"),
    address: text(formData, "address"),
    condition: text(formData, "condition"),
    cooperative: text(formData, "cooperative").replace(/\s+/g, " ").slice(0, 120),
    fiscal_code: cleanFiscalCode(text(formData, "fiscal_code")),
    birth_date: text(formData, "birth_date"),
    notes: text(formData, "notes"),
    start_date: text(formData, "start_date"),
    end_date: text(formData, "end_date"),
    next_checkup: text(formData, "next_checkup"),
    total_visits: text(formData, "total_visits"),
    visits_before: text(formData, "visits_before"),
    status: text(formData, "status") === "concluso" ? "concluso" : "attivo",
  };
  const slots = parseSlots(text(formData, "slots"));

  const fieldErrors: PatientFormState["fieldErrors"] = {};
  if (!data.first_name) fieldErrors.first_name = "Scrivi il nome.";
  if (!data.last_name) fieldErrors.last_name = "Scrivi il cognome.";
  if (data.fiscal_code && data.fiscal_code.length !== 16) {
    fieldErrors.fiscal_code = "Il codice fiscale ha 16 caratteri.";
  } else if (data.fiscal_code && !isValidFiscalCode(data.fiscal_code)) {
    fieldErrors.fiscal_code = "Il codice fiscale non torna: controlla lettere e numeri.";
  }
  if (data.birth_date && (!isISODate(data.birth_date) || data.birth_date < "1900-01-01" || data.birth_date > todayISO())) {
    fieldErrors.birth_date = "La data di nascita non è valida.";
  }
  if (data.phone && !/^\+?[\d\s().-]{6,20}$/.test(data.phone)) {
    fieldErrors.phone = "Usa solo numeri, spazi e + iniziale.";
  }
  if (!isISODate(data.start_date)) fieldErrors.start_date = "Scegli la data di inizio.";
  if (data.end_date && !isISODate(data.end_date)) {
    fieldErrors.end_date = "La data di fine non è valida.";
  } else if (data.end_date && isISODate(data.start_date) && data.end_date < data.start_date) {
    fieldErrors.end_date = "La fine viene prima dell'inizio.";
  }
  if (data.next_checkup && !isISODate(data.next_checkup)) {
    fieldErrors.next_checkup = "La data del controllo non è valida.";
  }
  if (data.total_visits && !/^[1-9]\d{0,2}$/.test(data.total_visits)) {
    fieldErrors.total_visits = "Scrivi un numero da 1 a 999.";
  }
  if (data.visits_before && !/^\d{1,3}$/.test(data.visits_before)) {
    fieldErrors.visits_before = "Scrivi un numero da 0 a 999.";
  }
  if (!slots) fieldErrors.slots = "Controlla gli orari: ogni giorno scelto deve avere un orario.";

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Alcuni campi sono da sistemare.", fieldErrors };
  }

  const { data: savedId, error } = await supabase.rpc("save_patient", {
    p_id: patientId,
    p_data: data,
    p_slots: slots,
  });

  if (error || typeof savedId !== "string") {
    return { error: "Salvataggio non riuscito. Controlla la connessione e riprova." };
  }

  revalidatePath("/", "layout");
  redirect(`/pazienti/${savedId}`);
}

/** Cambia (o toglie, con stringa vuota) la data del prossimo controllo. */
export async function updateCheckup(patientId: string, date: string): Promise<{ error?: string }> {
  if (date && !isISODate(date)) return { error: "Scegli una data valida." };
  const { supabase } = await requireUser();
  const { error, count } = await supabase
    .from("patients")
    .update({ next_checkup: date || null }, { count: "exact" })
    .eq("id", patientId);
  if (error || count !== 1) return { error: "Non salvato: controlla la connessione e riprova." };
  revalidatePath("/", "layout");
  return {};
}

/** Cancella definitivamente il paziente: con lui spariscono orari fissi e sedute registrate. */
export async function deletePatient(patientId: string): Promise<{ error?: string }> {
  const { supabase } = await requireUser();
  const { error, count } = await supabase
    .from("patients")
    .delete({ count: "exact" })
    .eq("id", patientId);

  if (error || count !== 1) {
    return { error: "Eliminazione non riuscita. Controlla la connessione e riprova." };
  }

  revalidatePath("/", "layout");
  redirect("/pazienti");
}
