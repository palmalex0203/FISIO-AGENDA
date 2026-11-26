"use client";

import { useState, useTransition } from "react";
import { deletePatient } from "../../actions";

/**
 * Eliminazione in due tocchi: il primo apre la conferma, il secondo cancella.
 * Spiega cosa si perde e ricorda che "Concluso" è l'alternativa che conserva la scheda.
 */
export function DeletePatient({ patientId, name }: { patientId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="min-h-12 w-full rounded-xl px-4 font-bold text-errore hover:bg-errore/10"
      >
        Elimina paziente
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-desc" className="rounded-2xl border-2 border-errore/40 bg-foglio p-4">
      <h2 id="delete-title" className="text-lg font-bold">
        Eliminare {name}?
      </h2>
      <p id="delete-desc" className="mt-1 text-grafite">
        Spariscono la scheda, gli orari e tutte le sedute registrate. Non si può annullare. Per
        toglierlo solo da Oggi e da Agenda, segnalo invece come «Concluso».
      </p>
      {error && (
        <p role="alert" className="mt-3 text-errore">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          disabled={pending}
          autoFocus
          onClick={() =>
            startTransition(async () => {
              const result = await deletePatient(patientId);
              if (result?.error) setError(result.error);
            })
          }
          className="min-h-14 rounded-xl bg-errore px-4 text-lg font-bold text-white disabled:opacity-60"
        >
          {pending ? "Eliminazione…" : "Elimina definitivamente"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setConfirming(false);
            setError(undefined);
          }}
          className="min-h-12 rounded-xl px-4 text-grafite hover:text-inchiostro"
        >
          Non eliminare
        </button>
      </div>
    </div>
  );
}
