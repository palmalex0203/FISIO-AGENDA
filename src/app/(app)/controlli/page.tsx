import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { daysBetween, todayISO } from "@/lib/dates";
import type { Patient } from "@/lib/types";
import { CheckupList, type CheckupPatient } from "./checkup-list";

export default async function ControlliPage() {
  const { supabase } = await requireUser();
  const today = todayISO();
  const { data, error } = await supabase
    .from("patients")
    .select("id, first_name, last_name, condition, next_checkup")
    .eq("status", "attivo")
    .order("next_checkup", { ascending: true, nullsFirst: false })
    .order("last_name")
    .returns<Pick<Patient, "id" | "first_name" | "last_name" | "condition" | "next_checkup">[]>();

  if (error) {
    return (
      <>
        <PageHeader title="Controlli" />
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          Non riesco a caricare i controlli. Controlla la connessione e ricarica la pagina.
        </p>
      </>
    );
  }

  const withDate = data.filter((p): p is CheckupPatient => p.next_checkup !== null);
  const overdue = withDate.filter((p) => daysBetween(today, p.next_checkup) < 0);
  const soon = withDate.filter((p) => {
    const d = daysBetween(today, p.next_checkup);
    return d >= 0 && d <= 7;
  });
  const later = withDate.filter((p) => daysBetween(today, p.next_checkup) > 7);
  const noDate = data.filter((p) => p.next_checkup === null);

  return (
    <>
      <PageHeader
        title="Controlli"
        subtitle={
          soon.length === 0
            ? "Nessun controllo nei prossimi 7 giorni"
            : soon.length === 1
              ? "1 controllo nei prossimi 7 giorni"
              : `${soon.length} controlli nei prossimi 7 giorni`
        }
      />
      <CheckupList today={today} overdue={overdue} soon={soon} later={later} noDate={noDate} />
    </>
  );
}
