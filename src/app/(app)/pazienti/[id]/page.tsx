import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { ContactActions } from "@/components/contact-actions";
import { VisitProgress } from "@/components/visit-progress";
import { btnSecondary } from "@/components/ui";
import { ageOn, daysBetween, formatDateMedium, hhmm, relativeDay, todayISO, weekdayLong } from "@/lib/dates";
import { fullName, mapsHref, phoneHref, sessionsPerWeek } from "@/lib/format";
import { getPatientOr404 } from "@/lib/patients";
import { getPatientVisits } from "@/lib/sessions";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-[0.875rem] text-grafite">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

export default async function PazientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPatientOr404(id);
  const visits = await getPatientVisits(p.id);
  const active = p.status === "attivo";
  const checkupSoon = p.next_checkup !== null && daysBetween(todayISO(), p.next_checkup) <= 7;

  return (
    <>
      <BackLink href="/pazienti">Pazienti</BackLink>

      <header className="mb-5">
        <h1 className="text-[1.75rem] font-bold leading-tight">{fullName(p)}</h1>
        {p.condition && <p className="mt-1 text-lg text-grafite">{p.condition}</p>}
        {!active && (
          <p className="mt-2 inline-block rounded-lg bg-linea/60 px-2.5 py-1 text-[0.875rem]">
            Trattamento concluso
          </p>
        )}
      </header>

      <ContactActions phone={p.phone} address={p.address} />

      <h2 className="mt-7 mb-2 px-1 font-bold">Sedute</h2>
      <div className="rounded-2xl border border-linea bg-foglio">
        {p.patient_slots.length === 0 ? (
          <p className="px-4 py-3 text-grafite">Nessun giorno fisso.</p>
        ) : (
          <>
            <ul className="divide-y divide-linea">
              {p.patient_slots.map((s) => (
                <li key={`${s.weekday}-${s.start_time}`} className="flex justify-between px-4 py-3">
                  <span className="first-letter:uppercase">{weekdayLong(s.weekday)}</span>
                  <span className="cifre font-bold">{hhmm(s.start_time)}</span>
                </li>
              ))}
            </ul>
            <p className="border-t border-linea px-4 py-2.5 text-[0.9375rem] text-grafite">
              {sessionsPerWeek(p.patient_slots.length)}
            </p>
          </>
        )}
      </div>

      {visits && (
        <>
          <h2 className="mt-7 mb-2 px-1 font-bold">Accessi</h2>
          <div className="rounded-2xl border border-linea bg-foglio px-4 py-3">
            <VisitProgress stats={visits} endDate={p.end_date} active={active} />
          </div>
        </>
      )}

      <h2 className="mt-7 mb-2 px-1 font-bold">Trattamento</h2>
      <dl className="divide-y divide-linea rounded-2xl border border-linea bg-foglio">
        <Row label="Cooperativa">
          {p.cooperative ?? <span className="text-grafite">Non indicata</span>}
        </Row>
        <Row label="Inizio">{formatDateMedium(p.start_date)}</Row>
        <Row label="Fine">
          {p.end_date ? formatDateMedium(p.end_date) : <span className="text-grafite">Nessuna scadenza</span>}
        </Row>
        <Row label="Prossimo controllo">
          {p.next_checkup ? (
            <span className={checkupSoon && active ? "font-bold text-ambra" : undefined}>
              {formatDateMedium(p.next_checkup)}
              <span className="font-normal text-grafite"> ({relativeDay(p.next_checkup, todayISO())})</span>
            </span>
          ) : (
            <span className="text-grafite">Non fissato</span>
          )}
        </Row>
      </dl>

      <h2 className="mt-7 mb-2 px-1 font-bold">Contatti</h2>
      <dl className="divide-y divide-linea rounded-2xl border border-linea bg-foglio">
        <Row label="Data di nascita">
          {p.birth_date ? (
            <>
              {formatDateMedium(p.birth_date)}
              <span className="text-grafite"> ({ageOn(p.birth_date, todayISO())} anni)</span>
            </>
          ) : (
            <span className="text-grafite">Non indicata</span>
          )}
        </Row>
        <Row label="Codice fiscale">
          {p.fiscal_code ? (
            <span className="cifre tracking-wider select-all">{p.fiscal_code}</span>
          ) : (
            <span className="text-grafite">Non indicato</span>
          )}
        </Row>
        <Row label="Telefono">
          {p.phone ? (
            <a href={phoneHref(p.phone)} className="cifre text-primario underline-offset-4 hover:underline">
              {p.phone}
            </a>
          ) : (
            <span className="text-grafite">Non indicato</span>
          )}
        </Row>
        <Row label="Indirizzo">
          {p.address ? (
            <a
              href={mapsHref(p.address)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primario underline-offset-4 hover:underline"
            >
              {p.address}
            </a>
          ) : (
            <span className="text-grafite">Non indicato</span>
          )}
        </Row>
      </dl>

      {p.notes && (
        <>
          <h2 className="mt-7 mb-2 px-1 font-bold">Note</h2>
          <p className="whitespace-pre-line rounded-2xl border border-linea bg-foglio px-4 py-3">{p.notes}</p>
        </>
      )}

      <Link href={`/pazienti/${p.id}/modifica`} className={`${btnSecondary} mt-8 w-full`}>
        Modifica scheda
      </Link>
    </>
  );
}
