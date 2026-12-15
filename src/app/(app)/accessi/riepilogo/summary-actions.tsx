"use client";

import { useState } from "react";

const btn = "tocco flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl font-bold";

/** Manda il riepilogo (WhatsApp, email…) oppure lo stampa / salva in PDF. */
export function SummaryActions({ text, title }: { text: string; title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
      } catch {
        // chiuso senza condividere: niente da fare
      }
      return;
    }
    // Sul computer: copia il testo, da incollare dove serve
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="flex gap-2 print:hidden">
      <button type="button" onClick={share} className={`${btn} bg-primario text-white hover:bg-primario-scuro`}>
        {copied ? "Testo copiato" : "Condividi"}
      </button>
      <button type="button" onClick={() => window.print()} className={`${btn} bg-primario-tenue text-primario-scuro`}>
        Stampa o PDF
      </button>
    </div>
  );
}
