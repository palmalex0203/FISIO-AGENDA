import { formatDateMedium } from "@/lib/dates";
import type { VisitStats } from "@/lib/visits";

const visits = (n: number) => (n === 1 ? "1 accesso" : `${n} accessi`);

/** Barra degli accessi fatti, quanti restano e gli avvisi utili. */
export function VisitProgress({
  stats,
  endDate,
  active = true,
}: {
  stats: VisitStats;
  endDate: string | null;
  active?: boolean;
}) {
  const { total, done, remaining, unmarked, finishDate, shortfall } = stats;
  const finished = remaining === 0;

  return (
    <>
      {total === null ? (
        <p>
          <span className="cifre font-bold">{visits(done)}</span> {done === 1 ? "fatto" : "fatti"}. Numero previsto
          non indicato.
        </p>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <p>
              <span className="cifre text-[1.375rem] font-bold">{done}</span>
              <span className="cifre text-grafite"> di {total} fatti</span>
            </p>
            <p className={`cifre font-bold ${finished ? "text-turchese" : "text-primario"}`}>
              {finished ? "Finiti" : remaining === 1 ? "Ne resta 1" : `Ne restano ${remaining}`}
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Accessi fatti"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={Math.min(done, total)}
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-primario-tenue"
          >
            <div
              className="h-full rounded-full bg-turchese"
              style={{ width: `${Math.min(100, (done / total) * 100)}%` }}
            />
          </div>
          {done > total && (
            <p className="mt-2 text-[0.9375rem] font-bold text-ambra">
              {visits(done - total)} oltre quelli previsti
            </p>
          )}
        </>
      )}

      {active && finishDate && (
        <p className="mt-2 text-[0.9375rem] text-grafite">Ultimo accesso previsto: {formatDateMedium(finishDate)}</p>
      )}
      {active && shortfall > 0 && endDate && (
        <p className="mt-2 text-[0.9375rem] font-bold text-ambra">
          {visits(shortfall)} {shortfall === 1 ? "resta fuori" : "restano fuori"} entro il {formatDateMedium(endDate)}
        </p>
      )}
      {active && unmarked > 0 && (
        <p className="mt-2 text-[0.9375rem] font-bold text-ambra">
          {unmarked === 1 ? "1 seduta passata da segnare" : `${unmarked} sedute passate da segnare`} in Agenda
        </p>
      )}
    </>
  );
}
