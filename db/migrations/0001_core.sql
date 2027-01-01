-- Smile Plus — core schema. Money is stored as integer paise. Instants are timestamptz; clinic-local
-- dates and times are date/time and are always interpreted in Asia/Kolkata.
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table app_meta (key text primary key, value text not null, updated_at timestamptz not null default now());
create table settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table counters (name text primary key, value integer not null default 0);
create table rate_limits (key text not null, window_start timestamptz not null, count integer not null default 1, primary key (key, window_start));

create table patients (
  id uuid primary key default gen_random_uuid(),
  patient_no text unique not null,
  name text not null check (length(name) between 2 and 120),
  phone text not null,
  email text,
  dob date,
  gender text check (gender in ('female','male','other','undisclosed')),
  address text,
  emergency_contact text,
  preferred_locale text not null default 'en' check (preferred_locale in ('en','gu','hi')),
  medical_alert text,
  consent_whatsapp boolean not null default false,
  consent_sms boolean not null default false,
  consent_email boolean not null default false,
  consent_updated_at timestamptz,
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index patients_phone on patients (phone);
create index patients_name on patients (lower(name));

create table users (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('admin','dentist','receptionist','patient')),
  name text not null,
  email text unique,
  phone text,
  password_hash text,
  patient_id uuid unique references patients(id) on delete cascade,
  active boolean not null default true,
  mfa_secret text,
  mfa_enabled boolean not null default false,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  check ((role = 'patient') = (patient_id is not null))
);
create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text unique not null,
  mfa_pending boolean not null default false,
  ip text, user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table portal_invites (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table doctors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete set null,
  name text not null,
  qualification text,
  registration_number text,
  registration_council text,
  registration_verified boolean not null default false,
  bio text,
  accepts_online boolean not null default true,
  active boolean not null default true,
  daily_limit integer check (daily_limit > 0),
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create table clinic_hours (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 0 and 6),
  opens time not null, closes time not null,
  check (closes > opens)
);
create table doctor_availability (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references doctors(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  starts time not null, ends time not null,
  check (ends > starts)
);
create table blocked_periods (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid references doctors(id) on delete cascade,
  kind text not null default 'holiday' check (kind in ('holiday','leave','block')),
  starts_on date not null, ends_on date not null,
  start_time time, end_time time,
  reason text,
  check (ends_on >= starts_on),
  check ((start_time is null) = (end_time is null)),
  check (end_time is null or end_time > start_time)
);
create table treatments (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  name_en text not null, name_gu text, name_hi text,
  duration_minutes integer not null default 30 check (duration_minutes between 10 and 240),
  service_verified boolean not null default false,
  verification_note text,
  published boolean not null default false,
  bookable boolean not null default false,
  price_from integer check (price_from >= 0),
  price_to integer check (price_to >= price_from),
  price_note text,
  price_published boolean not null default false,
  tax_percent numeric(5,2) not null default 0 check (tax_percent between 0 and 28),
  sort integer not null default 0
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  patient_id uuid not null references patients(id) on delete cascade,
  doctor_id uuid not null references doctors(id),
  treatment_id uuid not null references treatments(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null check (status in ('pending','confirmed','checked_in','completed','cancelled','no_show')),
  source text not null default 'website' check (source in ('website','portal','reception','phone')),
  is_follow_up boolean not null default false,
  note text,
  cancel_reason text,
  idempotency_key text unique,
  consent_at timestamptz,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- The database itself refuses overlapping live appointments for one dentist, whatever the application does.
  constraint appointments_no_overlap exclude using gist
    (doctor_id with =, tstzrange(starts_at, ends_at) with &&) where (status in ('pending','confirmed','checked_in','completed'))
);
create index appointments_starts on appointments (starts_at);
create index appointments_patient on appointments (patient_id, starts_at desc);
create table appointment_events (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  event text not null, detail text,
  actor text not null, created_at timestamptz not null default now()
);

create table files (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete cascade,
  category text not null check (category in ('xray','photo','consent','document','compliance','gallery')),
  label text,
  filename text not null, mime text not null, size integer not null, sha256 text not null,
  content bytea not null, -- AES-256-GCM ciphertext, never plaintext
  is_public boolean not null default false,
  shared_with_patient boolean not null default false,
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (not is_public or patient_id is null)
);
create table medical_histories (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  source text not null check (source in ('patient','staff')),
  conditions text, allergies text, medications text, previous_procedures text, dental_history text,
  tobacco text, pregnancy text,
  reviewed_by uuid references users(id) on delete set null, reviewed_at timestamptz,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table visits (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete set null,
  doctor_id uuid not null references doctors(id),
  visit_date date not null,
  chief_complaint text, examination text, diagnosis text, recommendations text, procedure_done text,
  follow_up_on date,
  status text not null default 'draft' check (status in ('draft','approved')),
  amends_id uuid references visits(id),
  approved_by uuid references users(id) on delete set null, approved_at timestamptz, approved_name text,
  shared_with_patient boolean not null default false,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table tooth_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  tooth smallint not null check (tooth in (
    11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28,31,32,33,34,35,36,37,38,41,42,43,44,45,46,47,48,
    51,52,53,54,55,61,62,63,64,65,71,72,73,74,75,81,82,83,84,85)),
  surfaces text[] not null default '{}',
  condition text not null,
  procedure text,
  status text not null check (status in ('observed','planned','in_progress','completed')),
  note text,
  recorded_by uuid references users(id) on delete set null, recorded_name text not null,
  created_at timestamptz not null default now(),
  voided_at timestamptz, voided_reason text
);
create index tooth_records_patient on tooth_records (patient_id, tooth, created_at desc);
create table treatment_plans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  doctor_id uuid not null references doctors(id),
  title text not null, details text,
  items jsonb not null default '[]',
  status text not null default 'draft' check (status in ('draft','approved','accepted','declined','completed')),
  approved_by uuid references users(id) on delete set null, approved_at timestamptz,
  patient_response_at timestamptz,
  created_at timestamptz not null default now()
);
create table consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  kind text not null check (kind in ('procedure','privacy','communication','photography')),
  subject text not null,
  explained text,
  signed_name text not null, relation text not null default 'self',
  method text not null check (method in ('paper','digital')),
  file_id uuid references files(id) on delete set null,
  recorded_by uuid references users(id) on delete set null,
  obtained_at timestamptz not null default now(), withdrawn_at timestamptz
);
create table prescriptions (
  id uuid primary key default gen_random_uuid(),
  rx_no text not null, version integer not null default 1,
  patient_id uuid not null references patients(id) on delete cascade,
  doctor_id uuid not null references doctors(id),
  rx_date date not null,
  clinical_notes text, items jsonb not null default '[]', advice text, follow_up_on date,
  status text not null default 'draft' check (status in ('draft','approved','superseded')),
  approved_by uuid references users(id) on delete set null, approved_at timestamptz, approved_name text,
  registration_snapshot text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (rx_no, version)
);

-- Approved clinical records are immutable: corrections are new, linked records.
create function protect_approved() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' and current_setting('app.erasure', true) is distinct from 'on' then
      raise exception 'approved records cannot be deleted' using errcode = '42501'; end if;
    return old;
  end if;
  if tg_table_name = 'visits' and old.status = 'approved' and
     (new.chief_complaint, new.examination, new.diagnosis, new.recommendations, new.procedure_done, new.visit_date, new.doctor_id, new.patient_id, new.status)
     is distinct from (old.chief_complaint, old.examination, old.diagnosis, old.recommendations, old.procedure_done, old.visit_date, old.doctor_id, old.patient_id, old.status) then
    raise exception 'approved visit notes are locked; add an amendment' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger visits_lock before update or delete on visits for each row execute function protect_approved();
create function protect_rx() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' and current_setting('app.erasure', true) is distinct from 'on' then
      raise exception 'approved prescriptions cannot be deleted' using errcode = '42501'; end if;
    return old;
  end if;
  if old.status <> 'draft' and (new.items, new.clinical_notes, new.advice, new.rx_date, new.doctor_id, new.patient_id)
     is distinct from (old.items, old.clinical_notes, old.advice, old.rx_date, old.doctor_id, old.patient_id) then
    raise exception 'approved prescriptions are locked; create a new version' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger prescriptions_lock before update or delete on prescriptions for each row execute function protect_rx();

create table audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid, actor_name text not null, actor_role text not null,
  action text not null, entity text not null, entity_id text,
  detail jsonb, ip text
);
create index audit_at on audit_logs (at desc);
create function audit_append_only() returns trigger language plpgsql as $$
begin raise exception 'audit log is append-only' using errcode = '42501'; end $$;
create trigger audit_immutable before update or delete on audit_logs for each row execute function audit_append_only();
