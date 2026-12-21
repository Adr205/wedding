-- Funciones para invitados: preguntas al confirmar (por persona, con nombre de
-- cada acompañante), recordatorios por WhatsApp, música en la invitación y
-- registro de llegada con QR. Solo agrega; no cambia datos existentes.

-- ── Preguntas al confirmar ──────────────────────────────────────────────────
create table if not exists public.event_rsvp_questions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 140),
  kind text not null default 'text' check (kind in ('text', 'choice')),
  options text[] not null default '{}',
  required boolean not null default false,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_event_rsvp_questions_event
  on public.event_rsvp_questions(event_id, display_order);

alter table public.event_rsvp_questions enable row level security;

drop policy if exists "event_rsvp_questions_owner_access" on public.event_rsvp_questions;
create policy "event_rsvp_questions_owner_access"
on public.event_rsvp_questions for all
using (exists (select 1 from public.events e where e.id = event_rsvp_questions.event_id and e.owner_id = auth.uid()))
with check (exists (select 1 from public.events e where e.id = event_rsvp_questions.event_id and e.owner_id = auth.uid()));

-- Los invitados ven las preguntas de invitaciones publicadas.
drop policy if exists "event_rsvp_questions_public_read" on public.event_rsvp_questions;
create policy "event_rsvp_questions_public_read"
on public.event_rsvp_questions for select
using (exists (select 1 from public.events e where e.id = event_rsvp_questions.event_id and e.is_published));

-- ── Personas de cada invitación: titular (position 0) y acompañantes ────────
create table if not exists public.event_guest_people (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.event_guests(id) on delete cascade,
  position int not null check (position between 0 and 20),
  name text not null check (char_length(name) between 1 and 100),
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (guest_id, position)
);

create index if not exists idx_event_guest_people_event on public.event_guest_people(event_id);

alter table public.event_guest_people enable row level security;

drop policy if exists "event_guest_people_owner_access" on public.event_guest_people;
create policy "event_guest_people_owner_access"
on public.event_guest_people for all
using (exists (select 1 from public.events e where e.id = event_guest_people.event_id and e.owner_id = auth.uid()))
with check (exists (select 1 from public.events e where e.id = event_guest_people.event_id and e.owner_id = auth.uid()));

-- ── Recordatorios y llegada por invitado ────────────────────────────────────
alter table public.event_guests
  add column if not exists reminded_at timestamptz,
  add column if not exists checkin_token uuid not null default gen_random_uuid(),
  add column if not exists checked_in_at timestamptz,
  add column if not exists arrived_count int not null default 0 check (arrived_count between 0 and 21);

create unique index if not exists idx_event_guests_checkin_token on public.event_guests(checkin_token);

-- ── Ajustes por evento: mensaje de recordatorio y link de recepción ─────────
create table if not exists public.event_guest_settings (
  event_id uuid primary key references public.events(id) on delete cascade,
  reminder_template text check (reminder_template is null or char_length(reminder_template) <= 1000),
  reception_token uuid not null default gen_random_uuid(),
  reception_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_event_guest_settings_reception on public.event_guest_settings(reception_token);

drop trigger if exists trg_event_guest_settings_updated_at on public.event_guest_settings;
create trigger trg_event_guest_settings_updated_at
before update on public.event_guest_settings
for each row execute function public.set_updated_at();

alter table public.event_guest_settings enable row level security;

drop policy if exists "event_guest_settings_owner_access" on public.event_guest_settings;
create policy "event_guest_settings_owner_access"
on public.event_guest_settings for all
using (exists (select 1 from public.events e where e.id = event_guest_settings.event_id and e.owner_id = auth.uid()))
with check (exists (select 1 from public.events e where e.id = event_guest_settings.event_id and e.owner_id = auth.uid()));

-- ── Música de la invitación ─────────────────────────────────────────────────
alter table public.event_themes
  add column if not exists music_url text,
  add column if not exists music_title text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-audio',
  'event-audio',
  true,
  15728640, -- 15 MB
  array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac']
)
on conflict (id) do nothing;
