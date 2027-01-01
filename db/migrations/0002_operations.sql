create table invoices (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  kind text not null check (kind in ('estimate','invoice')),
  patient_id uuid not null references patients(id) on delete cascade,
  doctor_id uuid references doctors(id),
  converted_from uuid references invoices(id),
  issue_date date not null, due_date date,
  status text not null default 'draft' check (status in ('draft','issued','converted','void')),
  subtotal integer not null default 0 check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0 and discount <= subtotal),
  discount_reason text, discount_by uuid references users(id) on delete set null,
  tax integer not null default 0 check (tax >= 0),
  total integer not null default 0 check (total >= 0),
  notes text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (discount = 0 or discount_reason is not null)
);
create table invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  treatment_id uuid references treatments(id),
  description text not null, tooth text,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  tax_percent numeric(5,2) not null default 0,
  sort integer not null default 0
);
create table payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique,
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount integer not null check (amount > 0),
  method text not null check (method in ('cash','upi','card','online')),
  status text not null check (status in ('created','captured','failed','reversed')),
  simulated boolean not null default false,
  reference text,
  provider_order_id text unique, provider_payment_id text unique,
  received_by uuid references users(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_invoice on payments (invoice_id);

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null, contact_person text, phone text, email text, gstin text, address text, notes text
);
create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null, sku text unique, category text not null check (category in ('consumable','instrument','medicine','implant','other')),
  unit text not null default 'piece', reorder_level integer not null default 0 check (reorder_level >= 0),
  location text, supplier_id uuid references suppliers(id) on delete set null,
  active boolean not null default true
);
create table inventory_batches (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references inventory_items(id) on delete cascade,
  batch_no text not null, expiry_date date,
  quantity integer not null default 0 check (quantity >= 0),
  unique (item_id, batch_no)
);
create table purchases (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references suppliers(id) on delete set null,
  item_id uuid not null references inventory_items(id),
  purchase_date date not null, bill_no text,
  batch_no text not null, expiry_date date,
  quantity integer not null check (quantity > 0),
  unit_cost integer not null default 0 check (unit_cost >= 0),
  created_at timestamptz not null default now()
);
create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references inventory_batches(id) on delete cascade,
  kind text not null check (kind in ('purchase','usage','wastage','expired','adjustment')),
  quantity integer not null check (quantity <> 0), -- signed
  note text, recorded_by text, created_at timestamptz not null default now()
);
create function apply_movement() returns trigger language plpgsql as $$
begin
  update inventory_batches set quantity = quantity + new.quantity where id = new.batch_id;
  return new;
end $$;
create trigger stock_apply after insert on stock_movements for each row execute function apply_movement();
create function purchase_to_stock() returns trigger language plpgsql as $$
declare b uuid;
begin
  insert into inventory_batches (item_id, batch_no, expiry_date) values (new.item_id, new.batch_no, new.expiry_date)
    on conflict (item_id, batch_no) do update set expiry_date = coalesce(excluded.expiry_date, inventory_batches.expiry_date) returning id into b;
  insert into stock_movements (batch_id, kind, quantity, note) values (b, 'purchase', new.quantity, 'Bill ' || coalesce(new.bill_no, 'not recorded'));
  return new;
end $$;
create trigger purchase_stock after insert on purchases for each row execute function purchase_to_stock();
create table equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null, serial_no text, purchased_on date, warranty_until date,
  service_interval_days integer check (service_interval_days > 0),
  last_service_on date, next_service_on date,
  status text not null default 'in_use' check (status in ('in_use','under_repair','retired')), notes text
);
create table maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references equipment(id) on delete cascade,
  done_on date not null, description text not null, vendor text, cost integer check (cost >= 0)
);
create function maintenance_applied() returns trigger language plpgsql as $$
begin
  update equipment set last_service_on = new.done_on,
    next_service_on = case when service_interval_days is null then next_service_on else new.done_on + service_interval_days end
  where id = new.equipment_id and (last_service_on is null or last_service_on <= new.done_on);
  return new;
end $$;
create trigger maintenance_apply after insert on maintenance_logs for each row execute function maintenance_applied();

create table notifications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references patients(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','sms','email')),
  template text not null, locale text not null default 'en',
  recipient text not null, body text not null, params jsonb not null default '[]',
  -- 'simulated' is a terminal state: nothing left the system. 'delivered' is only ever set by a provider webhook.
  status text not null default 'queued' check (status in ('queued','sending','simulated','sent','delivered','read','failed','skipped')),
  provider_id text, error text, attempts integer not null default 0,
  created_at timestamptz not null default now(), sent_at timestamptz, updated_at timestamptz not null default now()
);
create index notifications_created on notifications (created_at desc);

create table articles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  title_en text not null, title_gu text, title_hi text,
  excerpt_en text not null, excerpt_gu text, excerpt_hi text,
  body_en text not null, body_gu text, body_hi text,
  clinician_reviewed boolean not null default false,
  published boolean not null default false,
  published_on date not null default current_date
);
create table faqs (
  id uuid primary key default gen_random_uuid(),
  question_en text not null, question_gu text, question_hi text,
  answer_en text not null, answer_gu text, answer_hi text,
  published boolean not null default true, sort integer not null default 0
);
create table gallery_items (
  id uuid primary key default gen_random_uuid(),
  file_id uuid references files(id) on delete cascade,
  asset_path text,
  caption_en text not null, caption_gu text, caption_hi text, alt_text text not null,
  kind text not null check (kind in ('original','illustration')),
  permission_note text,
  published boolean not null default false, sort integer not null default 0,
  check (file_id is not null or asset_path is not null)
);
create table compliance_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('clinic_registration','professional_registration','biomedical_waste','radiation_safety','fire_safety','consent_form','insurance','other')),
  number text, issuer text, issued_on date, expires_on date,
  verified boolean not null default false,
  public boolean not null default false,
  file_id uuid references files(id) on delete set null, notes text
);
create table employees (
  id uuid primary key default gen_random_uuid(),
  name text not null, position text not null, qualification text, registration_no text, address text, phone text,
  joined_on date, left_on date
);
create table waste_logs (
  id uuid primary key default gen_random_uuid(),
  logged_on date not null, category text not null check (category in ('yellow','red','white','blue')),
  weight_grams integer not null check (weight_grams > 0), barcode text, handed_to text, notes text
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  kind text not null check (kind in ('enquiry','feedback','grievance')),
  name text not null, phone text, email text, rating smallint check (rating between 1 and 5),
  body text not null,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  response text, created_at timestamptz not null default now(), resolved_at timestamptz
);
create table privacy_requests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  kind text not null check (kind in ('access','correction','erasure','withdraw_consent','nominate')),
  details text, status text not null default 'open' check (status in ('open','in_progress','completed','declined')),
  response text, created_at timestamptz not null default now(), resolved_at timestamptz
);

-- Supabase exposes the public schema through its Data API. RLS with no policies closes that door for anon and
-- authenticated keys; the server connects as the table owner and enforces authorization in application code.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;
