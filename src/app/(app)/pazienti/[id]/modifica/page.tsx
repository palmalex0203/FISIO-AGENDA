import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { todayISO } from "@/lib/dates";
import { fullName } from "@/lib/format";
import { getCooperatives, getPatientOr404 } from "@/lib/patients";
import { savePatient } from "../../actions";
import { PatientForm } from "../../patient-form";
import { DeletePatient } from "./delete-patient";

export default async function ModificaPazientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [patient, cooperatives] = await Promise.all([getPatientOr404(id), getCooperatives()]);

  return (
    <>
      <BackLink href={`/pazienti/${patient.id}`}>{fullName(patient)}</BackLink>
      <PageHeader title="Modifica scheda" />
      <PatientForm
        action={savePatient.bind(null, patient.id)}
        patient={patient}
        cooperatives={cooperatives}
        defaultStartDate={todayISO()}
        cancelHref={`/pazienti/${patient.id}`}
      />
      <div className="mt-10 border-t border-linea pt-6">
        <DeletePatient patientId={patient.id} name={fullName(patient)} />
      </div>
    </>
  );
}
