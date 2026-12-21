-- Cámara de invitados: cada invitado toma un número limitado de fotos desde su
-- celular. Las fotos son privadas (solo las ve la pareja) y el invitado ve las
-- suyas cuando se revela el rollo, al día siguiente.
-- Todo el acceso público pasa por rutas API con el service client.

-- Ajustes por evento. Si opens_at/closes_at son null, la app usa el horario por
-- defecto: 2 h antes de main_date hasta las 6 a. m. del día siguiente (zona del evento).
create table if not exists public.event_camera_settings (
  event_id uuid primary key references public.events(id) on delete cascade,
  enabled boolean not null default false,
  shots_per_person int not null default 20 check (shots_per_person between 1 and 200),
  opens_at timestamptz,
  closes_at timestamptz,
  updated_at timestamptz not null default now(),
  check (opens_at is null or closes_at is null or closes_at > opens_at)
);

drop trigger if exists trg_event_camera_settings_updated_at on public.event_camera_settings;
create trigger trg_event_camera_settings_updated_at
before update on public.event_camera_settings
for each row execute function public.set_updated_at();

-- Token propio de la cámara: el QR de mesa entrega este y no el invite_token,
-- así encontrar a alguien por nombre no permite responder su RSVP.
alter table public.event_guests
  add column if not exists camera_token uuid not null default gen_random_uuid();
create unique index if not exists idx_event_guests_camera_token
  on public.event_guests(camera_token);

create table if not exists public.event_camera_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.event_guests(id) on delete cascade,
  shot_no int not null check (shot_no > 0),
  -- Id generado en el celular: si la subida se reintenta, no cuenta dos veces.
  client_id uuid not null unique,
  storage_path text not null,
  filtered_path text,
  width int,
  height int,
  taken_at timestamptz not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (guest_id, shot_no)
);

create index if not exists idx_event_camera_photos_event
  on public.event_camera_photos(event_id, taken_at);

alter table public.event_camera_settings enable row level security;
alter table public.event_camera_photos enable row level security;

drop policy if exists "event_camera_settings_owner_access" on public.event_camera_settings;
create policy "event_camera_settings_owner_access"
on public.event_camera_settings
for all
using (exists (select 1 from public.events e where e.id = event_camera_settings.event_id and e.owner_id = auth.uid()))
with check (exists (select 1 from public.events e where e.id = event_camera_settings.event_id and e.owner_id = auth.uid()));

drop policy if exists "event_camera_photos_owner_access" on public.event_camera_photos;
create policy "event_camera_photos_owner_access"
on public.event_camera_photos
for all
using (exists (select 1 from public.events e where e.id = event_camera_photos.event_id and e.owner_id = auth.uid()))
with check (exists (select 1 from public.events e where e.id = event_camera_photos.event_id and e.owner_id = auth.uid()));

-- Reserva el siguiente número de foto de un invitado sin pasar su límite.
-- Bloquea la fila del invitado para que dos subidas a la vez no se salten el límite.
-- Devuelve el shot_no (o el existente si client_id ya se registró), o null si ya no le quedan.
create or replace function public.camera_register_photo(
  p_event_id uuid,
  p_guest_id uuid,
  p_client_id uuid,
  p_limit int,
  p_storage_path text,
  p_filtered_path text,
  p_width int,
  p_height int,
  p_taken_at timestamptz
) returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing int;
  v_used int;
begin
  perform 1 from public.event_guests where id = p_guest_id and event_id = p_event_id for update;
  if not found then
    return null;
  end if;

  select shot_no into v_existing from public.event_camera_photos where client_id = p_client_id;
  if v_existing is not null then
    return v_existing;
  end if;

  select coalesce(max(shot_no), 0) into v_used from public.event_camera_photos where guest_id = p_guest_id;
  if v_used >= p_limit then
    return null;
  end if;

  insert into public.event_camera_photos
    (event_id, guest_id, shot_no, client_id, storage_path, filtered_path, width, height, taken_at)
  values
    (p_event_id, p_guest_id, v_used + 1, p_client_id, p_storage_path, p_filtered_path, p_width, p_height, p_taken_at);

  return v_used + 1;
end;
$$;

revoke all on function public.camera_register_photo(uuid, uuid, uuid, int, text, text, int, int, timestamptz) from public, anon, authenticated;

-- Bucket privado: sin políticas públicas, solo el service role lee y escribe.
-- La pareja ve las fotos con URLs firmadas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('camera-photos', 'camera-photos', false, 15728640, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;
