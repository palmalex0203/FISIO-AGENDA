-- Fisio Agenda — dati di esempio INVENTATI (nessun paziente reale)
-- Da eseguire nel SQL Editor di Supabase DOPO 0001_schema.sql
-- e DOPO aver creato il tuo utente (Authentication → Users → Add user).
-- Se ci sono già pazienti non fa nulla, quindi rieseguirlo non crea doppioni.

do $$
declare
  u uuid;
  p uuid;
begin
  select id into u from auth.users order by created_at limit 1;
  if u is null then
    raise exception 'Nessun utente: crealo prima in Authentication → Users → Add user';
  end if;

  if exists (select 1 from public.patients where user_id = u) then
    raise notice 'Ci sono già pazienti: dati di esempio non inseriti.';
    return;
  end if;

  -- 1. Lun-mer-ven alle 9:00
  insert into public.patients (user_id, first_name, last_name, phone, address, condition, notes, start_date, next_checkup)
  values (u, 'Giulia', 'Esempio', '+39 333 000 0001', 'Via dei Tigli 12, Napoli',
          'Protesi d''anca dx', 'Abita al 3° piano senza ascensore. Citofono "Esempio".',
          current_date - 21, current_date + 4)
  returning id into p;
  insert into public.patient_slots (user_id, patient_id, weekday, start_time)
  values (u, p, 1, '09:00'), (u, p, 3, '09:00'), (u, p, 5, '09:00');

  -- 2. Mar-gio alle 10:30
  insert into public.patients (user_id, first_name, last_name, phone, address, condition, notes, start_date, next_checkup)
  values (u, 'Marco', 'Prova', '+39 333 000 0002', 'Viale delle Magnolie 48, Napoli',
          'Lombalgia cronica', null,
          current_date - 40, current_date + 12)
  returning id into p;
  insert into public.patient_slots (user_id, patient_id, weekday, start_time)
  values (u, p, 2, '10:30'), (u, p, 4, '10:30');

  -- 3. Lun-mar-gio-ven alle 15:00
  insert into public.patients (user_id, first_name, last_name, phone, address, condition, notes, start_date, next_checkup)
  values (u, 'Anna', 'Fittizia', '+39 333 000 0003', 'Piazza del Glicine 3, Portici',
          'Esiti di ictus, emiparesi sx', 'La figlia è presente il martedì.',
          current_date - 90, current_date + 2)
  returning id into p;
  insert into public.patient_slots (user_id, patient_id, weekday, start_time)
  values (u, p, 1, '15:00'), (u, p, 2, '15:00'), (u, p, 4, '15:00'), (u, p, 5, '15:00');

  -- 4. Mer-sab alle 11:45
  insert into public.patients (user_id, first_name, last_name, phone, address, condition, notes, start_date, next_checkup)
  values (u, 'Luca', 'Campione', '+39 333 000 0004', 'Via degli Ulivi 7, Ercolano',
          'Ricostruzione LCA ginocchio sx', null,
          current_date - 10, current_date + 25)
  returning id into p;
  insert into public.patient_slots (user_id, patient_id, weekday, start_time)
  values (u, p, 3, '11:45'), (u, p, 6, '11:45');

  -- 5. Tutti i giorni feriali alle 17:30
  insert into public.patients (user_id, first_name, last_name, phone, address, condition, notes, start_date, next_checkup)
  values (u, 'Teresa', 'Modello', '+39 333 000 0005', 'Vico del Melograno 21, Napoli',
          'Frattura di femore, recupero deambulazione', 'Portare il deambulatore se non c''è.',
          current_date - 5, current_date + 6)
  returning id into p;
  insert into public.patient_slots (user_id, patient_id, weekday, start_time)
  values (u, p, 1, '17:30'), (u, p, 2, '17:30'), (u, p, 3, '17:30'), (u, p, 4, '17:30'), (u, p, 5, '17:30');

  -- 6. Trattamento concluso: non compare in Oggi né in Agenda
  insert into public.patients (user_id, first_name, last_name, phone, address, condition, notes, start_date, next_checkup, status)
  values (u, 'Paolo', 'Dimostrativo', '+39 333 000 0006', 'Via del Carrubo 9, Napoli',
          'Spalla congelata', 'Concluso con buon recupero.',
          current_date - 120, null, 'concluso')
  returning id into p;
  insert into public.patient_slots (user_id, patient_id, weekday, start_time)
  values (u, p, 2, '12:00'), (u, p, 4, '12:00');
end;
$$;
