import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { todayISO } from "@/lib/dates";
import { savePatient } from "../actions";
import { PatientForm } from "../patient-form";

export default function NuovoPazientePage() {
  return (
    <>
      <BackLink href="/pazienti">Pazienti</BackLink>
      <PageHeader title="Nuovo paziente" />
      <PatientForm action={savePatient.bind(null, null)} defaultStartDate={todayISO()} cancelHref="/pazienti" />
    </>
  );
}
