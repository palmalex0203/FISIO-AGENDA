import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { VisitProgress } from "@/components/visit-progress";
import { fullName } from "@/lib/format";
import { getVisits } from "@/lib/sessions";

export default async function AccessiPage() {
  const { rows, error } = await getVisits();
  // Prima chi sta per finire; in fondo chi non ha un numero di accessi
  const sorted = [...rows].sort(
    (a, b) =>
      (a.stats.remaining ?? Infinity) - (b.stats.remaining ?? Infinity) ||
      a.patient.last_name.localeCompare(b.patient.last_name),
  );

  return (
    <>
      <PageHeader title="Accessi" subtitle="Si contano da soli quando segni una seduta come fatta" />

      {error ? (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      ) : sorted.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea bg-foglio px-4 py-6 text-grafite">
          Nessun paziente in trattamento. Gli accessi compaiono qui quando ne aggiungi uno.
        </p>
      ) : (
        <ul className="space-y-3">
          {sorted.map(({ patient, stats }) => (
            <li key={patient.id} className="rounded-2xl border border-linea bg-foglio px-4 pt-1 pb-4">
              <Link
                href={`/pazienti/${patient.id}`}
                className="flex min-h-12 items-center justify-between gap-3 font-bold"
              >
                {fullName(patient)}
                <span className="text-grafite">
                  <ChevronIcon />
                </span>
              </Link>
              <VisitProgress stats={stats} endDate={patient.end_date} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
