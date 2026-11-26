/** Classi condivise per pulsanti e campi: grandi, facili da toccare (almeno 48px). */

export const btnPrimary =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-eucalipto px-5 text-lg font-bold text-white " +
  "transition-colors hover:bg-eucalipto-scuro disabled:opacity-60";

export const btnSecondary =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-linea bg-foglio px-5 text-lg font-bold " +
  "text-inchiostro transition-colors hover:border-eucalipto hover:text-eucalipto";

export const btnQuiet =
  "inline-flex min-h-12 items-center justify-center rounded-xl px-4 text-grafite underline-offset-4 " +
  "hover:text-inchiostro hover:underline";

export const inputBase =
  "mt-1.5 block w-full rounded-xl border border-linea bg-foglio px-4 text-[1.0625rem] text-inchiostro " +
  "placeholder:text-grafite/60 focus:border-eucalipto focus:outline-none focus:ring-2 focus:ring-eucalipto/30 " +
  "aria-[invalid=true]:border-errore";

export const input = `${inputBase} h-14`;
