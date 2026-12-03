import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { todayISO } from "@/lib/dates";
import { getCooperatives } from "@/lib/patients";
import { savePatient } from "../actions";
import { PatientForm } from "../patient-form";

export default async function NuovoPazientePage() {
  const cooperatives = await getCooperatives();
  return (
    <>
      <BackLink href="/pazienti">Pazienti</BackLink>
      <PageHeader title="Nuovo paziente" />
      <PatientForm
        action={savePatient.bind(null, null)}
        cooperatives={cooperatives}
        defaultStartDate={todayISO()}
        cancelHref="/pazienti"
      />
    </>
  );
}
