import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { PlusIcon } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import type { PatientWithSlots } from "@/lib/types";
import { PatientList } from "./patient-list";

export default async function PazientiPage() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("patients")
    .select("*, patient_slots(weekday, start_time)")
    .order("last_name")
    .order("first_name")
    .returns<PatientWithSlots[]>();

  return (
    <>
      <PageHeader title="Pazienti" />

      {error ? (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          Non riesco a caricare i pazienti. Controlla la connessione e ricarica la pagina.
        </p>
      ) : (
        // Spazio in fondo perché il pulsante + non copra l'ultimo paziente
        <div className="pb-20">
          <PatientList patients={data ?? []} />
        </div>
      )}

      <Link
        href="/pazienti/nuovo"
        aria-label="Aggiungi paziente"
        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-eucalipto text-white shadow-[0_6px_16px_-4px_rgb(35_84_74/0.55)] transition-colors hover:bg-eucalipto-scuro"
      >
        <span className="scale-125">
          <PlusIcon />
        </span>
      </Link>
    </>
  );
}
