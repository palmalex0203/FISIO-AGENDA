import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import type { PatientWithSlots } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un paziente con i suoi orari fissi, oppure la pagina 404 se non esiste (o non è tuo). */
export async function getPatientOr404(id: string): Promise<PatientWithSlots> {
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("patients")
    .select("*, patient_slots(weekday, start_time)")
    .eq("id", id)
    .maybeSingle<PatientWithSlots>();
  if (!data) notFound();
  data.patient_slots.sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));
  return data;
}
