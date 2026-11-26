"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { inputBase } from "@/components/ui";
import { dateParts, formatDateLong, relativeDay } from "@/lib/dates";
import { fullName } from "@/lib/format";
import type { Patient } from "@/lib/types";
import { updateCheckup } from "../pazienti/actions";

type Base = Pick<Patient, "id" | "first_name" | "last_name" | "condition" | "next_checkup">;
export type CheckupPatient = Base & { next_checkup: string };

type Tone = "overdue" | "soon" | "later" | "none";

const TONES: Record<Tone, { tile: string; card: string; when: string }> = {
  overdue: { tile: "bg-errore/10 text-errore", card: "border-errore/30", when: "text-errore font-bold" },
  soon: { tile: "bg-ambra-tenue text-ambra", card: "border-ambra/35", when: "text-ambra font-bold" },
  later: { tile: "bg-primario-tenue text-primario-scuro", card: "border-linea", when: "text-grafite" },
  none: { tile: "", card: "border-linea", when: "text-grafite" },
};

export function CheckupList({
  today,
  overdue,
  soon,
  later,
  noDate,
}: {
  today: string;
  overdue: CheckupPatient[];
  soon: CheckupPatient[];
  later: CheckupPatient[];
  noDate: Base[];
}) {
  if (overdue.length + soon.length + later.length + noDate.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-linea bg-foglio px-4 py-6 text-grafite">
        Nessun paziente in trattamento. I controlli compaiono qui quando fissi la data nella scheda di un paziente.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {overdue.length > 0 && (
        <Group title="Data passata" hint="Il controllo è già stato? Fissa il prossimo.">
          {overdue.map((p) => (
            <CheckupItem key={p.id} p={p} tone="overdue" today={today} />
          ))}
        </Group>
      )}
      <Group title="Entro 7 giorni">
        {soon.length === 0 ? (
          <p className="px-1 text-grafite">Nessuno. La settimana è libera da controlli.</p>
        ) : (
          soon.map((p) => <CheckupItem key={p.id} p={p} tone="soon" today={today} />)
        )}
      </Group>
      {later.length > 0 && (
        <Group title="Più avanti">
          {later.map((p) => (
            <CheckupItem key={p.id} p={p} tone="later" today={today} />
          ))}
        </Group>
      )}
      {noDate.length > 0 && (
        <Group title="Senza data">
          {noDate.map((p) => (
            <CheckupItem key={p.id} p={p} tone="none" today={today} />
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="px-1 text-lg font-bold">{title}</h2>
      {hint && <p className="px-1 text-[0.9375rem] text-grafite">{hint}</p>}
      <ul className="mt-2 space-y-2">{children}</ul>
    </section>
  );
}

function CheckupItem({ p, tone, today }: { p: Base; tone: Tone; today: string }) {
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(p.next_checkup ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const style = TONES[tone];
  const parts = p.next_checkup ? dateParts(p.next_checkup) : null;

  function save(value: string) {
    setError(undefined);
    startTransition(async () => {
      const result = await updateCheckup(p.id, value);
      if (result.error) setError(result.error);
      else setEditing(false);
    });
  }

  return (
    <li className={`rounded-2xl border bg-foglio ${style.card}`}>
      <div className="flex items-center gap-3 p-3">
        {parts ? (
          <div
            className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl leading-none ${style.tile}`}
            aria-hidden
          >
            <span className="cifre text-[1.375rem] font-bold">{parts.day}</span>
            <span className="mt-0.5 text-[0.8125rem]">{parts.month}</span>
          </div>
        ) : null}

        <Link href={`/pazienti/${p.id}`} className="min-w-0 flex-1 py-0.5">
          <span className="block truncate font-bold">{fullName(p)}</span>
          {p.condition && <span className="block truncate text-[0.9375rem] text-grafite">{p.condition}</span>}
          {p.next_checkup && (
            <span className={`block text-[0.9375rem] ${style.when}`}>
              <span className="sr-only">{formatDateLong(p.next_checkup)}, </span>
              {relativeDay(p.next_checkup, today)}
            </span>
          )}
        </Link>

        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 shrink-0 rounded-xl px-3 text-[0.9375rem] font-bold text-primario hover:bg-primario-tenue"
          >
            {p.next_checkup ? "Cambia" : "Fissa data"}
          </button>
        )}
      </div>

      {editing && (
        <form
          className="border-t border-linea px-3 pt-3 pb-3"
          onSubmit={(e) => {
            e.preventDefault();
            save(date);
          }}
        >
          <label className="block">
            <span className="font-bold">Prossimo controllo</span>
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputBase} h-12`}
              autoFocus
            />
          </label>
          {error && (
            <p role="alert" className="mt-2 text-errore">
              {error}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setDate(p.next_checkup ?? "");
                setError(undefined);
              }}
              className="min-h-12 rounded-xl border border-linea font-bold"
            >
              Indietro
            </button>
            <button
              type="submit"
              disabled={pending || !date}
              className="min-h-12 rounded-xl bg-primario font-bold text-white disabled:opacity-60"
            >
              {pending ? "Salvataggio…" : "Salva data"}
            </button>
          </div>
          {p.next_checkup && (
            <button
              type="button"
              disabled={pending}
              onClick={() => save("")}
              className="mt-1 min-h-11 w-full text-grafite underline underline-offset-4"
            >
              Togli la data
            </button>
          )}
        </form>
      )}
    </li>
  );
}
