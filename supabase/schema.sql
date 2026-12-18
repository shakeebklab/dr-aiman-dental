-- ============================================================================
-- Supabase Schema for Dr. Vance Dental Care (Appointments, Services, Slots & Tracking)
-- Run this once in your Supabase Dashboard -> SQL Editor (already applied to
-- the "dental-clinic-booking" project).
--
-- Access model:
--   * Public visitors (anon) can: read services/prices, read active time slots,
--     read closed dates & blocked slots, check which slots are taken (no patient
--     data exposed), track their own appointment with booking_code + email,
--     and create a new *pending* appointment.
--   * Only users whose app_metadata.role = 'doctor' can view, update, or
--     delete appointments and manage services / time slots / closed dates /
--     blocked slots. (app_metadata can only be set by the service role.)
-- ============================================================================

create extension if not exists pgcrypto;

-- Helper: is the current JWT a doctor account?
create or replace function public.is_doctor()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'doctor', false);
$$;

-- 1. Appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  booking_code text check (booking_code is null or char_length(booking_code) between 4 and 24),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200),
  phone text not null default '' check (char_length(phone) <= 40),
  service text not null check (char_length(service) <= 80),
  service_price text not null default '' check (char_length(service_price) <= 60),
  preferred_date date not null,
  preferred_time text not null check (char_length(preferred_time) <= 40),
  message text not null default '' check (char_length(message) <= 2000),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- Prevents double-booking at the database level (race-condition safe)
create unique index if not exists unique_active_appointment_slot
  on public.appointments (preferred_date, preferred_time)
  where status <> 'cancelled';

create unique index if not exists unique_appointment_booking_code
  on public.appointments (upper(booking_code))
  where booking_code is not null;

create index if not exists idx_appointments_track_lookup
  on public.appointments (upper(booking_code), lower(email));

-- 2. Services & pricing (full doctor CRUD)
create table if not exists public.clinic_services (
  slug text primary key,
  title text not null,
  price_range text not null,
  duration text not null,
  description text not null,
  sort_order integer not null default 100,
  updated_at timestamptz not null default now()
);

insert into public.clinic_services (slug, title, price_range, duration, description, sort_order)
values
  ('general-dental-care', 'General dental care', '$95 – $185', '45 min', 'We are excited to meet you and provide the best dental care for your family.', 1),
  ('dental-implants', 'Dental implants', '$1,850 – $3,200', '60 min consult', 'Precision implant planning with restorative outcomes designed to feel natural.', 2),
  ('cosmetic-dentistry', 'Cosmetic dentistry', '$450 – $1,250', '60 min', 'Smile design, veneers, and contouring tailored to facial balance and confidence.', 3),
  ('teeth-whitening', 'Teeth whitening', '$299', '50 min', 'Professional whitening treatments for a brighter smile with safe enamel care.', 4)
on conflict (slug) do nothing;

-- 3. Manageable clinic time slots (full doctor CRUD)
create table if not exists public.clinic_time_slots (
  id uuid primary key default gen_random_uuid(),
  slot_label text not null unique check (char_length(trim(slot_label)) between 3 and 60),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.clinic_time_slots (slot_label, sort_order, is_active)
values
  ('09:00 AM – 10:00 AM', 1, true),
  ('10:30 AM – 11:30 AM', 2, true),
  ('12:00 PM – 01:00 PM', 3, true),
  ('02:00 PM – 03:00 PM', 4, true),
  ('03:30 PM – 04:30 PM', 5, true),
  ('05:00 PM – 06:00 PM', 6, true)
on conflict (slot_label) do nothing;

-- 4. Closed dates
create table if not exists public.blocked_dates (
  blocked_date date primary key,
  reason text not null default 'Clinic closed',
  created_at timestamptz not null default now()
);

-- 5. Blocked time slots (per specific date)
create table if not exists public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  slot_time text not null,
  unique (slot_date, slot_time)
);

-- 6. Public slot-availability lookup (no patient PII exposed)
create or replace function public.get_unavailable_slots(target_date date)
returns table (slot_time text, reason text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.preferred_time, 'booked'::text
  from public.appointments a
  where a.preferred_date = target_date
    and a.status <> 'cancelled'
  union
  select b.slot_time, 'blocked'::text
  from public.blocked_slots b
  where b.slot_date = target_date;
$$;

revoke execute on function public.get_unavailable_slots(date) from public;
grant execute on function public.get_unavailable_slots(date) to anon, authenticated;

-- 7. Secure patient appointment status lookup (requires BOTH booking_code AND email)
create or replace function public.track_appointment(p_booking_code text, p_email text)
returns table (
  booking_code text,
  full_name text,
  service text,
  service_price text,
  preferred_date date,
  preferred_time text,
  status text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.booking_code,
    a.full_name,
    a.service,
    a.service_price,
    a.preferred_date,
    a.preferred_time,
    a.status,
    a.created_at
  from public.appointments a
  where a.booking_code is not null
    and upper(trim(a.booking_code)) = upper(trim(p_booking_code))
    and lower(trim(a.email)) = lower(trim(p_email))
  limit 1;
$$;

revoke execute on function public.track_appointment(text, text) from public;
grant execute on function public.track_appointment(text, text) to anon, authenticated;

-- 8. Table grants (Data API) + Row Level Security
grant select, insert, update, delete on public.appointments to authenticated;
grant insert on public.appointments to anon;
grant select on public.clinic_services, public.clinic_time_slots, public.blocked_dates, public.blocked_slots to anon, authenticated;
grant insert, update, delete on public.clinic_services, public.clinic_time_slots, public.blocked_dates, public.blocked_slots to authenticated;

alter table public.appointments enable row level security;
alter table public.clinic_services enable row level security;
alter table public.clinic_time_slots enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.blocked_slots enable row level security;

-- Appointments
drop policy if exists "Anyone can create appointments" on public.appointments;
create policy "Anyone can create appointments"
  on public.appointments for insert
  to anon, authenticated
  with check (status = 'pending' and preferred_date >= current_date);

drop policy if exists "Authenticated doctor can manage appointments" on public.appointments;
drop policy if exists "Doctor can view appointments" on public.appointments;
create policy "Doctor can view appointments"
  on public.appointments for select
  to authenticated
  using ((select public.is_doctor()));

drop policy if exists "Doctor can update appointments" on public.appointments;
create policy "Doctor can update appointments"
  on public.appointments for update
  to authenticated
  using ((select public.is_doctor()))
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can delete appointments" on public.appointments;
create policy "Doctor can delete appointments"
  on public.appointments for delete
  to authenticated
  using ((select public.is_doctor()));

-- Services
drop policy if exists "Public can view clinic services" on public.clinic_services;
create policy "Public can view clinic services"
  on public.clinic_services for select
  to anon, authenticated
  using (true);

drop policy if exists "Doctor can insert clinic services" on public.clinic_services;
create policy "Doctor can insert clinic services"
  on public.clinic_services for insert
  to authenticated
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can update clinic services" on public.clinic_services;
create policy "Doctor can update clinic services"
  on public.clinic_services for update
  to authenticated
  using ((select public.is_doctor()))
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can delete clinic services" on public.clinic_services;
create policy "Doctor can delete clinic services"
  on public.clinic_services for delete
  to authenticated
  using ((select public.is_doctor()));

-- Time slots
drop policy if exists "Public can view clinic time slots" on public.clinic_time_slots;
create policy "Public can view clinic time slots"
  on public.clinic_time_slots for select
  to anon, authenticated
  using (true);

drop policy if exists "Doctor can insert clinic time slots" on public.clinic_time_slots;
create policy "Doctor can insert clinic time slots"
  on public.clinic_time_slots for insert
  to authenticated
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can update clinic time slots" on public.clinic_time_slots;
create policy "Doctor can update clinic time slots"
  on public.clinic_time_slots for update
  to authenticated
  using ((select public.is_doctor()))
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can delete clinic time slots" on public.clinic_time_slots;
create policy "Doctor can delete clinic time slots"
  on public.clinic_time_slots for delete
  to authenticated
  using ((select public.is_doctor()));

-- Blocked dates
drop policy if exists "Public can view blocked dates" on public.blocked_dates;
create policy "Public can view blocked dates"
  on public.blocked_dates for select
  to anon, authenticated
  using (true);

drop policy if exists "Doctor can manage blocked dates" on public.blocked_dates;
drop policy if exists "Doctor can insert blocked dates" on public.blocked_dates;
create policy "Doctor can insert blocked dates"
  on public.blocked_dates for insert
  to authenticated
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can delete blocked dates" on public.blocked_dates;
create policy "Doctor can delete blocked dates"
  on public.blocked_dates for delete
  to authenticated
  using ((select public.is_doctor()));

-- Blocked slots
drop policy if exists "Public can view blocked slots" on public.blocked_slots;
create policy "Public can view blocked slots"
  on public.blocked_slots for select
  to anon, authenticated
  using (true);

drop policy if exists "Doctor can manage blocked slots" on public.blocked_slots;
drop policy if exists "Doctor can insert blocked slots" on public.blocked_slots;
create policy "Doctor can insert blocked slots"
  on public.blocked_slots for insert
  to authenticated
  with check ((select public.is_doctor()));

drop policy if exists "Doctor can delete blocked slots" on public.blocked_slots;
create policy "Doctor can delete blocked slots"
  on public.blocked_slots for delete
  to authenticated
  using ((select public.is_doctor()));
