import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { VisitProgress } from "@/components/visit-progress";
import { fullName } from "@/lib/format";
import { getVisits } from "@/lib/sessions";

const NO_COOP = "Senza cooperativa";

export default async function AccessiPage() {
  const { rows, error } = await getVisits();

  // Un gruppo per cooperativa (in fondo chi non ce l'ha); dentro, prima chi sta per finire
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const name = row.patient.cooperative ?? NO_COOP;
    groups.set(name, [...(groups.get(name) ?? []), row]);
  }
  const ordered = [...groups.entries()]
    .sort(([a], [b]) => (a === NO_COOP ? 1 : b === NO_COOP ? -1 : a.localeCompare(b, "it")))
    .map(([name, list]) => ({
      name,
      list: list.sort(
        (a, b) =>
          (a.stats.remaining ?? Infinity) - (b.stats.remaining ?? Infinity) ||
          a.patient.last_name.localeCompare(b.patient.last_name),
      ),
    }));
  // Con una sola cooperativa (o nessuna) i titoli dei gruppi non aggiungono niente
  const showGroups = ordered.length > 1 || (ordered.length === 1 && ordered[0].name !== NO_COOP);

  return (
    <>
      <PageHeader title="Accessi" subtitle="Si contano da soli quando segni una seduta come fatta" />

      <div className="mb-6 grid grid-cols-2 gap-2">
        <Link href="/accessi/riepilogo?periodo=settimana" className="scheda tocco flex min-h-14 flex-col justify-center px-4 py-2">
          <span className="font-bold text-primario">Riepilogo</span>
          <span className="text-[0.9375rem] text-grafite">della settimana</span>
        </Link>
        <Link href="/accessi/riepilogo?periodo=mese" className="scheda tocco flex min-h-14 flex-col justify-center px-4 py-2">
          <span className="font-bold text-primario">Riepilogo</span>
          <span className="text-[0.9375rem] text-grafite">del mese</span>
        </Link>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea bg-foglio px-4 py-6 text-grafite">
          Nessun paziente in trattamento. Gli accessi compaiono qui quando ne aggiungi uno.
        </p>
      ) : (
        <div className="space-y-7">
          {ordered.map(({ name, list }) => (
            <section key={name} aria-label={showGroups ? undefined : "Pazienti"}>
              {showGroups && (
                <h2 className="mb-2 px-1 font-bold">
                  {name} <span className="cifre font-normal text-grafite">({list.length})</span>
                </h2>
              )}
              <ul className="space-y-3">
                {list.map(({ patient, stats }) => (
                  <li key={patient.id} className="scheda px-4 pt-1 pb-4">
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
            </section>
          ))}
        </div>
      )}
    </>
  );
}
