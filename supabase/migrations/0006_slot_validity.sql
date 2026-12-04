-- Fisio Agenda — orari fissi con data di validità.
-- Cambiare i giorni o gli orari di un paziente non deve riscrivere le settimane già passate:
-- ogni orario vale da valid_from (vuoto = dall'inizio) a valid_to (vuoto = senza fine).
-- Gli orari "attuali" sono quelli con valid_to vuoto.

alter table public.patient_slots
  add column valid_from date,
  add column valid_to date,
  add constraint patient_slots_validity check (valid_from is null or valid_to is null or valid_to >= valid_from),
  drop constraint patient_slots_patient_id_weekday_start_time_key;

-- un solo orario attuale per paziente, giorno e ora
create unique index patient_slots_current_key
  on public.patient_slots (patient_id, weekday, start_time) where valid_to is null;

create or replace function public.save_patient(p_id uuid, p_data jsonb, p_slots jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_today date := (now() at time zone 'Europe/Rome')::date;
  v_from date;
  v_same boolean;
begin
  if p_id is null then
    insert into public.patients
      (first_name, last_name, phone, address, condition, notes, start_date, end_date, next_checkup, status,
       total_visits, visits_before, cooperative)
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
      coalesce(nullif(p_data->>'visits_before', '')::smallint, 0),
      nullif(trim(p_data->>'cooperative'), '')
    )
    returning id into v_id;

    insert into public.patient_slots (patient_id, weekday, start_time)
    select v_id, (s->>'weekday')::smallint, (s->>'start_time')::time
    from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) as s;
    return v_id;
  end if;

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
    -- una versione dell'app che non conosce ancora un campo non deve cancellarlo
    total_visits  = case when p_data ? 'total_visits'
                         then nullif(p_data->>'total_visits', '')::smallint else total_visits end,
    visits_before = case when p_data ? 'visits_before'
                         then coalesce(nullif(p_data->>'visits_before', '')::smallint, 0) else visits_before end,
    cooperative   = case when p_data ? 'cooperative'
                         then nullif(trim(p_data->>'cooperative'), '') else cooperative end
  where id = p_id
  returning id, greatest(v_today, start_date) into v_id, v_from;

  if v_id is null then
    raise exception 'Paziente non trovato' using errcode = 'P0002';
  end if;

  -- gli orari cambiano solo se sono davvero diversi da quelli attuali
  select coalesce(
    (select array_agg(weekday::text || '|' || start_time::text order by weekday, start_time)
       from public.patient_slots where patient_id = v_id and valid_to is null)
    = (select array_agg((s->>'weekday')::smallint::text || '|' || (s->>'start_time')::time::text
                        order by (s->>'weekday')::smallint, (s->>'start_time')::time)
         from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) as s),
    false)
    or (not exists (select 1 from public.patient_slots where patient_id = v_id and valid_to is null)
        and jsonb_array_length(coalesce(p_slots, '[]'::jsonb)) = 0)
  into v_same;

  if not v_same then
    -- orari che dovevano ancora iniziare: si tolgono e basta
    delete from public.patient_slots
     where patient_id = v_id and valid_to is null and valid_from is not null and valid_from >= v_from;
    -- gli altri restano validi fino al giorno prima: le settimane passate non cambiano
    update public.patient_slots set valid_to = v_from - 1
     where patient_id = v_id and valid_to is null;
    insert into public.patient_slots (patient_id, weekday, start_time, valid_from)
    select v_id, (s->>'weekday')::smallint, (s->>'start_time')::time, v_from
    from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) as s;
  end if;

  return v_id;
end;
$$;
