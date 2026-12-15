import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { BackLink } from "@/components/back-link";
import { ContactActions } from "@/components/contact-actions";
import { VisitProgress } from "@/components/visit-progress";
import { ageOn, daysBetween, formatDateMedium, hhmm, relativeDay, todayISO, weekdayShort } from "@/lib/dates";
import { fullName, mapsHref, phoneHref } from "@/lib/format";
import { getPatientOr404 } from "@/lib/patients";
import { getPatientVisits } from "@/lib/sessions";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-[0.9375rem] text-grafite">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

const missing = (text: string) => <span className="text-grafite">{text}</span>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 px-1 text-[0.9375rem] font-bold text-grafite">{title}</h2>
      {children}
    </section>
  );
}

export default async function PazientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPatientOr404(id);
  const visits = await getPatientVisits(p.id);
  const today = todayISO();
  const active = p.status === "attivo";
  const checkupSoon = p.next_checkup !== null && daysBetween(today, p.next_checkup) <= 7;
  const slots = [...p.patient_slots].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));
  const subtitle = [p.birth_date && `${ageOn(p.birth_date, today)} anni`, p.cooperative].filter(Boolean).join(" · ");

  return (
    <>
      <div className="flex items-center justify-between">
        <BackLink href="/pazienti">Pazienti</BackLink>
        <Link
          href={`/pazienti/${p.id}/modifica`}
          className="tocco -mr-2 mb-3 inline-flex min-h-11 items-center rounded-xl px-3 font-bold text-primario hover:bg-primario-tenue"
        >
          Modifica
        </Link>
      </div>

      <header className="scheda p-5">
        <div className="flex items-center gap-4">
          <Avatar id={p.id} firstName={p.first_name} lastName={p.last_name} size="lg" />
          <div className="min-w-0">
            <h1 className="text-[1.625rem] leading-tight font-bold tracking-tight">{fullName(p)}</h1>
            {subtitle && <p className="text-grafite">{subtitle}</p>}
          </div>
        </div>
        {p.condition && <p className="mt-3 leading-snug">{p.condition}</p>}
        {!active && (
          <p className="mt-3 inline-block rounded-lg bg-linea/60 px-2.5 py-1 text-[0.875rem]">Trattamento concluso</p>
        )}
        {active && slots.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Giorni fissi">
            {slots.map((s) => (
              <li
                key={`${s.weekday}-${s.start_time}`}
                className="cifre rounded-full bg-primario-tenue px-3 py-1.5 text-[0.9375rem] font-bold text-primario-scuro"
              >
                <span className="capitalize">{weekdayShort(s.weekday)}</span> {hhmm(s.start_time)}
              </li>
            ))}
          </ul>
        )}
        {(p.phone || p.address) && (
          <div className="mt-5">
            <ContactActions phone={p.phone} address={p.address} />
          </div>
        )}
      </header>

      {visits && (
        <Section title="Accessi">
          <div className="scheda px-4 py-4">
            <VisitProgress stats={visits} endDate={p.end_date} active={active} />
          </div>
        </Section>
      )}

      <Section title="Trattamento">
        <dl className="scheda divide-y divide-linea/70">
          <Row label="Inizio">{formatDateMedium(p.start_date)}</Row>
          <Row label="Fine">{p.end_date ? formatDateMedium(p.end_date) : missing("Nessuna scadenza")}</Row>
          <Row label="Prossimo controllo">
            {p.next_checkup ? (
              <span className={checkupSoon && active ? "font-bold text-ambra" : undefined}>
                {formatDateMedium(p.next_checkup)}
                <span className="block text-[0.875rem] font-normal text-grafite">{relativeDay(p.next_checkup, today)}</span>
              </span>
            ) : (
              missing("Non fissato")
            )}
          </Row>
          <Row label="Cooperativa">{p.cooperative ?? missing("Non indicata")}</Row>
        </dl>
      </Section>

      <Section title="Dati del paziente">
        <dl className="scheda divide-y divide-linea/70">
          <Row label="Nato il">{p.birth_date ? formatDateMedium(p.birth_date) : missing("Non indicato")}</Row>
          <Row label="Codice fiscale">
            {p.fiscal_code ? <span className="cifre tracking-wider select-all">{p.fiscal_code}</span> : missing("Non indicato")}
          </Row>
          <Row label="Telefono">
            {p.phone ? (
              <a href={phoneHref(p.phone)} className="cifre font-bold text-primario">
                {p.phone}
              </a>
            ) : (
              missing("Non indicato")
            )}
          </Row>
          <Row label="Indirizzo">
            {p.address ? (
              <a href={mapsHref(p.address)} target="_blank" rel="noopener noreferrer" className="font-bold text-primario">
                {p.address}
              </a>
            ) : (
              missing("Non indicato")
            )}
          </Row>
        </dl>
      </Section>

      {p.notes && (
        <Section title="Note">
          <p className="scheda px-4 py-3 whitespace-pre-line">{p.notes}</p>
        </Section>
      )}
    </>
  );
}
