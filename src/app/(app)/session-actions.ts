"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { isISODate } from "@/lib/dates";
import type { SessionStatus } from "@/lib/types";

/** Quanto serve al server per ritrovare una seduta, con o senza riga nel database. */
export type SessionRef = {
  sessionId: string | null;
  patientId: string;
  plannedDate: string | null;
  plannedTime: string | null;
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const STATUSES: SessionStatus[] = ["programmata", "fatta", "annullata"];
const FAIL = { error: "Non salvato: controlla la connessione e riprova." };

/**
 * Segna una seduta come fatta, annullata o di nuovo da fare.
 * Se la seduta torna esattamente come prevista dalla regola fissa, la riga di eccezione si cancella.
 */
export async function setSessionStatus(ref: SessionRef, status: SessionStatus): Promise<{ error?: string }> {
  if (!STATUSES.includes(status)) return FAIL;
  const { supabase } = await requireUser();

  if (ref.sessionId) {
    const { data: row, error } = await supabase
      .from("sessions")
      .select("id, planned_date, planned_time, date, start_time")
      .eq("id", ref.sessionId)
      .maybeSingle();
    if (error || !row) return FAIL;

    const backToPlan =
      status === "programmata" &&
      row.planned_date === row.date &&
      row.planned_time?.slice(0, 5) === row.start_time.slice(0, 5);

    const result = backToPlan
      ? await supabase.from("sessions").delete().eq("id", row.id)
      : await supabase.from("sessions").update({ status }).eq("id", row.id);
    if (result.error) return FAIL;
  } else {
    // Seduta ancora solo "prevista": si crea la riga di eccezione nel giorno e all'ora della regola
    if (!ref.plannedDate || !isISODate(ref.plannedDate) || !ref.plannedTime || !TIME.test(ref.plannedTime)) {
      return FAIL;
    }
    if (status === "programmata") return {}; // è già così
    const { error } = await supabase.from("sessions").upsert(
      {
        patient_id: ref.patientId,
        planned_date: ref.plannedDate,
        planned_time: ref.plannedTime,
        date: ref.plannedDate,
        start_time: ref.plannedTime,
        status,
      },
      { onConflict: "patient_id,planned_date,planned_time" },
    );
    if (error) return FAIL;
  }

  revalidatePath("/", "layout");
  return {};
}

/**
 * Sposta una singola seduta a un altro giorno e/o orario.
 * Se la si riporta esattamente dove la prevedeva la regola, l'eccezione sparisce.
 */
export async function moveSession(ref: SessionRef, date: string, time: string): Promise<{ error?: string }> {
  if (!isISODate(date) || !TIME.test(time)) {
    return { error: "Scegli un giorno e un orario validi." };
  }
  const { supabase } = await requireUser();

  if (ref.sessionId) {
    const { data: row, error } = await supabase
      .from("sessions")
      .select("id, planned_date, planned_time, status")
      .eq("id", ref.sessionId)
      .maybeSingle();
    if (error || !row) return FAIL;

    // Spostare una seduta annullata è recuperarla: nel nuovo giorno torna da fare
    const status = row.status === "annullata" ? "programmata" : row.status;
    const backToPlan =
      status === "programmata" && row.planned_date === date && row.planned_time?.slice(0, 5) === time;

    const result = backToPlan
      ? await supabase.from("sessions").delete().eq("id", row.id)
      : await supabase.from("sessions").update({ date, start_time: time, status }).eq("id", row.id);
    if (result.error) return FAIL;
  } else {
    if (!ref.plannedDate || !isISODate(ref.plannedDate) || !ref.plannedTime || !TIME.test(ref.plannedTime)) {
      return FAIL;
    }
    if (ref.plannedDate === date && ref.plannedTime === time) return {}; // nessuno spostamento
    const { error } = await supabase.from("sessions").upsert(
      {
        patient_id: ref.patientId,
        planned_date: ref.plannedDate,
        planned_time: ref.plannedTime,
        date,
        start_time: time,
        status: "programmata",
      },
      { onConflict: "patient_id,planned_date,planned_time" },
    );
    if (error) return FAIL;
  }

  revalidatePath("/", "layout");
  return {};
}
