# Fisio Agenda

Web app personale (PWA) per gestire pazienti, sedute e controlli.
Next.js 16 (App Router) + TypeScript + Tailwind 4, Supabase per database e login, deploy su Vercel.

## Come sono salvate le sedute

- `patients`: la scheda del paziente.
- `patient_slots`: i giorni e gli orari fissi (es. lun 10:00, mer 10:00, ven 10:00).
  Le **sedute a settimana** sono il numero di questi orari.
- `sessions`: solo le sedute che si discostano dalla regola: fatte, spostate,
  annullate o extra. Le altre l'app le calcola al volo dai giorni fissi.

Tutte le tabelle hanno la Row Level Security attiva: ognuno vede solo le proprie righe,
e senza login non si vede niente.

## Preparare Supabase (una volta sola)

1. Crea un progetto su [supabase.com](https://supabase.com) (regione consigliata: Frankfurt o Milano).
2. **SQL Editor → New query**: incolla `supabase/migrations/0001_schema.sql` e premi **Run**.
3. **Authentication → Sign In / Providers → Email**: disattiva **Allow new users to sign up**
   (niente registrazione pubblica).
4. **Authentication → Users → Add user → Create new user**: la tua email e password,
   con **Auto Confirm User** spuntato.
5. Di nuovo nel SQL Editor: incolla `supabase/seed.sql` e premi **Run** (pazienti di esempio inventati).
6. **Project Settings → API Keys**: copia l'URL del progetto e la chiave *publishable* (o *anon*).

## Variabili d'ambiente

Copia `.env.example` in `.env.local` e incolla i due valori del punto 6.
Su Vercel vanno messe le stesse due variabili in **Settings → Environment Variables**.

## Pubblicazione

- Online su https://fisio-agenda-pi.vercel.app (Vercel, team PROFOR, progetto `fisio-agenda`).
- Ogni push su `main` del repository GitHub viene pubblicato da Vercel in automatico.
- Le funzioni girano a Francoforte (`fra1` in `vercel.json`), vicino al database Supabase (eu-central-1).

## Comandi

```
npm install
npm run dev     # http://localhost:3000
npm run build
```
