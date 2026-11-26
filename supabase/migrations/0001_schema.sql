-- Fisio Agenda — schema iniziale
-- Da incollare nel SQL Editor di Supabase ed eseguire una volta sola.
--
-- Tre tabelle:
--   patients       la scheda del paziente
--   patient_slots  i giorni e gli orari fissi (lun 10:00, mer 10:00, ...)
--   sessions       solo le sedute che hanno qualcosa di diverso dalla regola:
--                  fatte, spostate, annullate, oppure extra.
-- Le sedute "normali" non si salvano: l'app le calcola dai giorni fissi.
-- Così cambiare l'orario di un paziente aggiorna da solo tutte le settimane future.

-- ─── Aggiornamento automatico di updated_at ──────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ─── Pazienti ────────────────────────────────────────────────────────────
create table public.patients (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  first_name    text not null check (length(trim(first_name)) > 0),
  last_name     text not null check (length(trim(last_name)) > 0),
  phone         text,
  address       text,
  condition     text,               -- patologia
  notes         text,
  start_date    date not null default current_date,
  next_checkup  date,               -- data del prossimo controllo
  status        text not null default 'attivo' check (status in ('attivo', 'concluso')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index patients_user_status_idx on public.patients (user_id, status);
create index patients_user_checkup_idx on public.patients (user_id, next_checkup);

create trigger patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

-- ─── Giorni e orari fissi ────────────────────────────────────────────────
-- Le sedute a settimana sono il numero di righe di questa tabella per paziente.
create table public.patient_slots (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id  uuid not null references public.patients (id) on delete cascade,
  weekday     smallint not null check (weekday between 1 and 7),  -- 1 = lunedì … 7 = domenica
  start_time  time not null,
  unique (patient_id, weekday, start_time)
);

create index patient_slots_patient_idx on public.patient_slots (patient_id);

-- ─── Sedute con un'eccezione ─────────────────────────────────────────────
-- planned_date/planned_time: la seduta della regola fissa a cui si riferisce la riga.
--   Vuoti per una seduta extra, fuori dalla regola.
-- date/start_time: quando si fa davvero (uguale al previsto, o spostata).
create table public.sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id    uuid not null references public.patients (id) on delete cascade,
  planned_date  date,
  planned_time  time,
  date          date not null,
  start_time    time not null,
  status        text not null default 'programmata'
                check (status in ('programmata', 'fatta', 'annullata')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check ((planned_date is null) = (planned_time is null)),
  unique (patient_id, planned_date, planned_time)
);

create index sessions_user_date_idx on public.sessions (user_id, date);
create index sessions_user_planned_idx on public.sessions (user_id, planned_date);

create trigger sessions_updated_at
  before update on public.sessions
  for each row execute function public.set_updated_at();

-- ─── Accesso: solo l'utente collegato, solo ai propri dati ───────────────
alter table public.patients      enable row level security;
alter table public.patient_slots enable row level security;
alter table public.sessions      enable row level security;

grant select, insert, update, delete on public.patients, public.patient_slots, public.sessions to authenticated;
revoke all on public.patients, public.patient_slots, public.sessions from anon;

create policy "Solo i propri pazienti" on public.patients
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Solo i propri orari" on public.patient_slots
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.patients p
                where p.id = patient_id and p.user_id = (select auth.uid()))
  );

create policy "Solo le proprie sedute" on public.sessions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.patients p
                where p.id = patient_id and p.user_id = (select auth.uid()))
  );
