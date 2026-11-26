import Link from "next/link";
import { BackIcon, ChevronIcon } from "@/components/icons";
import { addDays, formatWeekRange, isISODate, mondayOf, todayISO } from "@/lib/dates";
import { fullName } from "@/lib/format";
import { missingSessions } from "@/lib/schedule";
import { getOccurrences } from "@/lib/sessions";
import { AgendaWeek } from "./agenda-week";

const navBtn =
  "flex h-12 w-12 items-center justify-center rounded-xl border border-linea bg-foglio text-inchiostro hover:border-primario hover:text-primario";

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ settimana?: string }>;
}) {
  const { settimana } = await searchParams;
  const today = todayISO();
  const thisMonday = mondayOf(today);
  const monday = settimana && isISODate(settimana) ? mondayOf(settimana) : thisMonday;
  const sunday = addDays(monday, 6);
  const { occurrences, patients, error } = await getOccurrences(monday, sunday);
  const toRecover = missingSessions(patients, occurrences, monday, sunday);

  const weekHref = (m: string) => (m === thisMonday ? "/agenda" : `/agenda?settimana=${m}`);
  const count = occurrences.filter((o) => o.status !== "annullata").length;

  return (
    <>
      <header className="mb-5">
        <h1 className="text-[1.75rem] font-bold leading-tight">Agenda</h1>
        <div className="mt-3 flex items-center gap-2">
          <Link href={weekHref(addDays(monday, -7))} className={navBtn} aria-label="Settimana precedente">
            <BackIcon />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <p className="font-bold first-letter:uppercase">{formatWeekRange(monday)}</p>
            <p className="text-[0.9375rem] text-grafite">
              {count === 1 ? "1 seduta" : `${count} sedute`}
            </p>
          </div>
          <Link href={weekHref(addDays(monday, 7))} className={navBtn} aria-label="Settimana successiva">
            <ChevronIcon />
          </Link>
        </div>
        {monday !== thisMonday && (
          <Link
            href="/agenda"
            className="mt-2 flex min-h-11 items-center justify-center text-primario underline underline-offset-4"
          >
            Torna a questa settimana
          </Link>
        )}
      </header>

      {error ? (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      ) : (
        <>
          {toRecover.length > 0 && (
            <section
              aria-labelledby="da-recuperare"
              className="mb-6 rounded-2xl border border-ambra/35 bg-ambra-tenue px-4 py-3"
            >
              <h2 id="da-recuperare" className="font-bold text-ambra">
                Da recuperare in questa settimana
              </h2>
              <ul className="mt-1">
                {toRecover.map(({ patient, missing }) => (
                  <li key={patient.id}>
                    {fullName(patient)}: {missing === 1 ? "1 seduta" : `${missing} sedute`}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[0.9375rem] text-grafite">
                Apri la seduta annullata e usa «Sposta» per rifarla in un altro giorno della settimana.
              </p>
            </section>
          )}
          <AgendaWeek monday={monday} today={today} occurrences={occurrences} />
        </>
      )}
    </>
  );
}
