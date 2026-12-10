"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { btnPrimary, btnQuiet, input, inputBase } from "@/components/ui";
import { WEEKDAYS, hhmm } from "@/lib/dates";
import { sessionsPerWeek } from "@/lib/format";
import type { PatientStatus, PatientWithSlots } from "@/lib/types";
import type { PatientField, PatientFormState } from "./actions";

type Props = {
  action: (prev: PatientFormState, formData: FormData) => Promise<PatientFormState>;
  patient?: PatientWithSlots;
  /** Cooperative già usate, proposte mentre si scrive. */
  cooperatives: string[];
  defaultStartDate: string;
  cancelHref: string;
};

const DEFAULT_TIME = "09:00";

export function PatientForm({ action, patient, cooperatives, defaultStartDate, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [status, setStatus] = useState<PatientStatus>(patient?.status ?? "attivo");
  // giorno della settimana → orario "HH:MM"
  const [schedule, setSchedule] = useState<Map<number, string>>(
    () => new Map(patient?.patient_slots.map((s) => [s.weekday, hhmm(s.start_time)]) ?? []),
  );
  const [lastTime, setLastTime] = useState(
    patient?.patient_slots.length ? hhmm(patient.patient_slots[0].start_time) : DEFAULT_TIME,
  );

  const errors = state.fieldErrors ?? {};
  const err = (field: PatientField) =>
    errors[field] ? (
      <span id={`${field}-error`} className="mt-1 block text-[0.9375rem] text-errore">
        {errors[field]}
      </span>
    ) : null;
  const aria = (field: PatientField) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  function toggleDay(day: number) {
    setSchedule((prev) => {
      const next = new Map(prev);
      if (next.has(day)) next.delete(day);
      else next.set(day, lastTime);
      return next;
    });
  }

  function setTime(day: number, time: string) {
    setSchedule((prev) => new Map(prev).set(day, time));
    if (time) setLastTime(time);
  }

  const slots = [...schedule.entries()]
    .sort(([a], [b]) => a - b)
    .map(([weekday, start_time]) => ({ weekday, start_time }));

  return (
    <form
      noValidate
      className="space-y-8"
      onSubmit={(e) => {
        // Invio manuale: così i campi non si svuotano se il server segnala un errore
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {state.error && (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {state.error}
        </p>
      )}

      <section className="space-y-5">
        <h2 className="text-lg font-bold">Dati del paziente</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="font-bold">Nome</span>
            <input name="first_name" defaultValue={patient?.first_name} autoComplete="off" autoCapitalize="words" className={input} {...aria("first_name")} />
            {err("first_name")}
          </label>
          <label className="block">
            <span className="font-bold">Cognome</span>
            <input name="last_name" defaultValue={patient?.last_name} autoComplete="off" autoCapitalize="words" className={input} {...aria("last_name")} />
            {err("last_name")}
          </label>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="font-bold">Codice fiscale</span>
            <input
              name="fiscal_code"
              defaultValue={patient?.fiscal_code ?? ""}
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className={`${input} cifre uppercase tracking-wider`}
              {...aria("fiscal_code")}
            />
            {err("fiscal_code")}
          </label>
          <label className="block">
            <span className="font-bold">Data di nascita</span>
            <input
              name="birth_date"
              type="date"
              min="1900-01-01"
              defaultValue={patient?.birth_date ?? ""}
              className={input}
              {...aria("birth_date")}
            />
            {err("birth_date")}
          </label>
        </div>
        <label className="block">
          <span className="font-bold">Telefono</span>
          <input name="phone" type="tel" inputMode="tel" defaultValue={patient?.phone ?? ""} autoComplete="off" placeholder="+39 …" className={`${input} cifre`} {...aria("phone")} />
          {err("phone")}
        </label>
        <label className="block">
          <span className="font-bold">Indirizzo</span>
          <input name="address" defaultValue={patient?.address ?? ""} autoComplete="off" placeholder="Via, numero civico, città" className={input} />
          <span className="mt-1 block text-[0.9375rem] text-grafite">Scrivi anche la città: serve al navigatore.</span>
        </label>
        <label className="block">
          <span className="font-bold">Patologia</span>
          <input name="condition" defaultValue={patient?.condition ?? ""} autoComplete="off" className={input} />
        </label>
        <label className="block">
          <span className="font-bold">Cooperativa</span>
          <input
            name="cooperative"
            list="cooperative-usate"
            maxLength={120}
            defaultValue={patient?.cooperative ?? ""}
            autoComplete="off"
            autoCapitalize="words"
            className={input}
          />
          <datalist id="cooperative-usate">
            {cooperatives.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {cooperatives.length > 0 && (
            <span className="mt-1 block text-[0.9375rem] text-grafite">
              Scegli tra quelle già usate o scrivine una nuova.
            </span>
          )}
        </label>
      </section>

      <section>
        <h2 className="text-lg font-bold">Giorni e orari fissi</h2>
        <p className="mt-1 text-grafite">Tocca i giorni della seduta, poi scegli l&apos;orario.</p>

        <div role="group" aria-label="Giorni della seduta" className="mt-4 grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((d) => (
            <button
              key={d.n}
              type="button"
              aria-pressed={schedule.has(d.n)}
              aria-label={d.long}
              onClick={() => toggleDay(d.n)}
              className="min-h-12 rounded-xl border border-linea bg-foglio text-[0.9375rem] capitalize text-grafite transition-colors aria-pressed:border-primario aria-pressed:bg-primario aria-pressed:font-bold aria-pressed:text-white"
            >
              {d.short}
            </button>
          ))}
        </div>

        {slots.length > 0 && (
          <ul className="mt-4 divide-y divide-linea rounded-2xl border border-linea bg-foglio">
            {slots.map(({ weekday, start_time }) => {
              const day = WEEKDAYS[weekday - 1];
              return (
                <li key={weekday} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
                  <label htmlFor={`time-${weekday}`} className="flex-1 capitalize">
                    {day.long}
                  </label>
                  <input
                    id={`time-${weekday}`}
                    type="time"
                    step={300}
                    required
                    value={start_time}
                    onChange={(e) => setTime(weekday, e.target.value)}
                    className={`${inputBase} cifre mt-0 h-12 w-36! shrink-0 text-center font-bold`}
                  />
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-3 text-[0.9375rem] text-grafite" aria-live="polite">
          {slots.length === 0 ? "Nessun giorno scelto." : sessionsPerWeek(slots.length)}
        </p>
        {err("slots")}
        <input type="hidden" name="slots" value={JSON.stringify(slots)} />
      </section>

      <section className="space-y-5">
        <h2 className="text-lg font-bold">Trattamento</h2>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="font-bold">Inizio</span>
            <input name="start_date" type="date" defaultValue={patient?.start_date ?? defaultStartDate} className={input} {...aria("start_date")} />
            {err("start_date")}
          </label>
          <label className="block">
            <span className="font-bold">Fine</span>
            <input name="end_date" type="date" defaultValue={patient?.end_date ?? ""} className={input} {...aria("end_date")} />
            {err("end_date")}
          </label>
        </div>
        <p className="-mt-3 text-[0.9375rem] text-grafite">
          Dopo la data di fine le sedute non compaiono più. Lasciala vuota se non c&apos;è scadenza.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="font-bold">Accessi previsti</span>
            <input name="total_visits" inputMode="numeric" autoComplete="off" defaultValue={patient?.total_visits ?? ""} className={`${input} cifre`} {...aria("total_visits")} />
            {err("total_visits")}
          </label>
          <label className="block">
            <span className="font-bold">Già fatti prima</span>
            <input name="visits_before" inputMode="numeric" autoComplete="off" defaultValue={patient?.visits_before ?? 0} className={`${input} cifre`} {...aria("visits_before")} />
            {err("visits_before")}
          </label>
        </div>
        <p className="-mt-3 text-[0.9375rem] text-grafite">
          Le sedute segnate come fatte si contano da sole. In «Già fatti prima» metti solo quelle
          fatte senza segnarle nell&apos;app.
        </p>
        <label className="block">
          <span className="font-bold">Prossimo controllo</span>
          <input name="next_checkup" type="date" defaultValue={patient?.next_checkup ?? ""} className={input} {...aria("next_checkup")} />
          {err("next_checkup")}
        </label>

        <fieldset>
          <legend className="font-bold">Stato</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-primario-tenue/70 p-1">
            {(["attivo", "concluso"] as const).map((value) => (
              <label
                key={value}
                className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg text-grafite has-checked:bg-foglio has-checked:font-bold has-checked:text-inchiostro has-checked:shadow-sm has-focus-visible:outline-3 has-focus-visible:outline-primario"
              >
                <input
                  type="radio"
                  name="status"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  className="sr-only"
                />
                {value === "attivo" ? "In trattamento" : "Concluso"}
              </label>
            ))}
          </div>
          {status === "concluso" && (
            <p className="mt-2 text-[0.9375rem] text-grafite">
              Un paziente concluso non compare più in Oggi e in Agenda. La scheda resta salvata.
            </p>
          )}
        </fieldset>
      </section>

      <section>
        <label className="block">
          <span className="text-lg font-bold">Note</span>
          <textarea
            name="notes"
            rows={4}
            defaultValue={patient?.notes ?? ""}
            placeholder="Piano, citofono, cosa portare…"
            className={`${inputBase} py-3 leading-relaxed`}
          />
        </label>
      </section>

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Salvataggio…" : patient ? "Salva modifiche" : "Salva paziente"}
        </button>
        <Link href={cancelHref} className={btnQuiet}>
          Annulla
        </Link>
      </div>
    </form>
  );
}
