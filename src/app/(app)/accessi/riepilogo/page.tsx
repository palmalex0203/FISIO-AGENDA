import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { BackIcon, ChevronIcon } from "@/components/icons";
import {
  addDays,
  addMonths,
  formatMonth,
  formatWeekRange,
  isISODate,
  monthRange,
  mondayOf,
  todayISO,
} from "@/lib/dates";
import { fullName } from "@/lib/format";
import { getSummary } from "@/lib/sessions";
import type { SummaryGroup } from "@/lib/summary";
import { SummaryActions } from "./summary-actions";

type Period = "settimana" | "mese";

const navBtn = "scheda tocco flex h-12 w-12 shrink-0 items-center justify-center text-inchiostro hover:text-primario";

const accessi = (n: number) => (n === 1 ? "1 accesso" : `${n} accessi`);

/** "lun 7, mer 9, ven 11" in settimana; "7, 9, 11, 14" nel mese (il mese è nel titolo). */
function datesLabel(dates: string[], period: Period): string {
  const day = (iso: string) => String(Number(iso.slice(8)));
  if (period === "mese") return dates.map(day).join(", ");
  const names = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
  return dates.map((d) => `${names[new Date(`${d}T12:00:00Z`).getUTCDay()]} ${day(d)}`).join(", ");
}

/** Testo semplice da mandare su WhatsApp o per email. */
function asText(title: string, groups: SummaryGroup[], total: number, period: Period): string {
  const lines = [`Riepilogo accessi · ${title}`, `Totale: ${accessi(total)}`];
  for (const g of groups) {
    lines.push("", `${g.cooperative} (${accessi(g.total)})`);
    for (const { patient, dates } of g.patients) {
      const cf = patient.fiscal_code ? ` · ${patient.fiscal_code}` : "";
      lines.push(`• ${fullName(patient)}${cf}: ${accessi(dates.length)} (${datesLabel(dates, period)})`);
    }
  }
  return lines.join("\n");
}

export default async function RiepilogoPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; da?: string }>;
}) {
  const params = await searchParams;
  const period: Period = params.periodo === "settimana" ? "settimana" : "mese";
  const today = todayISO();
  const anchor = params.da && isISODate(params.da) ? params.da : today;

  const { from, to } = period === "mese" ? monthRange(anchor) : { from: mondayOf(anchor), to: addDays(mondayOf(anchor), 6) };
  const title = period === "mese" ? formatMonth(from) : formatWeekRange(from);
  const prev = period === "mese" ? addMonths(from, -1) : addDays(from, -7);
  const next = period === "mese" ? addMonths(from, 1) : addDays(from, 7);
  const isCurrent = today >= from && today <= to;
  const href = (p: Period, da?: string) => `/accessi/riepilogo?periodo=${p}${da ? `&da=${da}` : ""}`;

  const { groups, total, error } = await getSummary(from, to);

  return (
    <>
      <div className="print:hidden">
        <BackLink href="/accessi">Accessi</BackLink>
      </div>

      <header className="mb-5">
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Riepilogo accessi</h1>

        <div role="group" aria-label="Periodo" className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-linea/50 p-1 print:hidden">
          {(["settimana", "mese"] as const).map((p) => (
            <Link
              key={p}
              href={href(p, anchor === today ? undefined : from)}
              aria-current={p === period ? "page" : undefined}
              className={`tocco flex min-h-11 items-center justify-center rounded-xl text-[0.9375rem] capitalize ${
                p === period ? "bg-foglio font-bold shadow-sm" : "text-grafite"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Link href={href(period, prev)} className={`${navBtn} print:hidden`} aria-label="Periodo precedente">
            <BackIcon />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-lg font-bold first-letter:uppercase">{title}</p>
            <p className="cifre text-[0.9375rem] text-grafite">{accessi(total)} fatti</p>
          </div>
          <Link href={href(period, next)} className={`${navBtn} print:hidden`} aria-label="Periodo successivo">
            <ChevronIcon />
          </Link>
        </div>
        {!isCurrent && (
          <Link
            href={href(period)}
            className="mt-1 flex min-h-11 items-center justify-center text-primario underline underline-offset-4 print:hidden"
          >
            Torna {period === "mese" ? "a questo mese" : "a questa settimana"}
          </Link>
        )}
      </header>

      {error ? (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      ) : total === 0 ? (
        <p className="scheda px-5 py-6 text-center text-grafite">Nessun accesso segnato come fatto in questo periodo.</p>
      ) : (
        <>
          <SummaryActions text={asText(title, groups, total, period)} title={`Riepilogo accessi ${title}`} />
          <div className="mt-5 space-y-6">
            {groups.map((g) => (
              <section key={g.cooperative} className="break-inside-avoid">
                <h2 className="mb-2 flex items-baseline justify-between px-1">
                  <span className="font-bold">{g.cooperative}</span>
                  <span className="cifre text-[0.9375rem] font-bold text-primario">{accessi(g.total)}</span>
                </h2>
                <ul className="scheda divide-y divide-linea/70 print:shadow-none print:ring-1 print:ring-linea">
                  {g.patients.map(({ patient, dates }) => (
                    <li key={patient.id} className="px-4 py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <Link href={`/pazienti/${patient.id}`} className="min-w-0 truncate font-bold">
                          {fullName(patient)}
                        </Link>
                        <span className="cifre shrink-0 font-bold">{dates.length}</span>
                      </div>
                      {patient.fiscal_code && (
                        <p className="cifre text-[0.875rem] tracking-wide text-grafite">{patient.fiscal_code}</p>
                      )}
                      <p className="cifre mt-0.5 text-[0.9375rem] text-grafite">{datesLabel(dates, period)}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
