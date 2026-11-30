-- Fisio Agenda — accessi.
-- total_visits:  accessi autorizzati dal PAI (vuoto = non indicato)
-- visits_before: accessi già fatti prima di usare l'app
-- Gli accessi fatti non si salvano a parte: sono visits_before + le sedute "fatta".

alter table public.patients
  add column total_visits smallint check (total_visits between 1 and 999),
  add column visits_before smallint not null default 0 check (visits_before between 0 and 999);

create or replace function public.save_patient(p_id uuid, p_data jsonb, p_slots jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_id is null then
    insert into public.patients
      (first_name, last_name, phone, address, condition, notes, start_date, end_date, next_checkup, status,
       total_visits, visits_before)
    values (
      trim(p_data->>'first_name'),
      trim(p_data->>'last_name'),
      nullif(trim(p_data->>'phone'), ''),
      nullif(trim(p_data->>'address'), ''),
      nullif(trim(p_data->>'condition'), ''),
      nullif(trim(p_data->>'notes'), ''),
      (p_data->>'start_date')::date,
      nullif(p_data->>'end_date', '')::date,
      nullif(p_data->>'next_checkup', '')::date,
      p_data->>'status',
      nullif(p_data->>'total_visits', '')::smallint,
      coalesce(nullif(p_data->>'visits_before', '')::smallint, 0)
    )
    returning id into v_id;
  else
    update public.patients set
      first_name   = trim(p_data->>'first_name'),
      last_name    = trim(p_data->>'last_name'),
      phone        = nullif(trim(p_data->>'phone'), ''),
      address      = nullif(trim(p_data->>'address'), ''),
      condition    = nullif(trim(p_data->>'condition'), ''),
      notes        = nullif(trim(p_data->>'notes'), ''),
      start_date   = (p_data->>'start_date')::date,
      end_date     = nullif(p_data->>'end_date', '')::date,
      next_checkup = nullif(p_data->>'next_checkup', '')::date,
      status       = p_data->>'status',
      -- una versione dell'app che non conosce ancora gli accessi non deve cancellarli
      total_visits  = case when p_data ? 'total_visits'
                           then nullif(p_data->>'total_visits', '')::smallint else total_visits end,
      visits_before = case when p_data ? 'visits_before'
                           then coalesce(nullif(p_data->>'visits_before', '')::smallint, 0) else visits_before end
    where id = p_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Paziente non trovato' using errcode = 'P0002';
    end if;

    delete from public.patient_slots where patient_id = v_id;
  end if;

  insert into public.patient_slots (patient_id, weekday, start_time)
  select v_id, (s->>'weekday')::smallint, (s->>'start_time')::time
  from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) as s;

  return v_id;
end;
$$;
