import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import { CAMERA_BUCKET, DEFAULT_CAMERA_SETTINGS, SIGNED_URL_SECONDS, type CameraSettings } from "./server";
import { cameraState, defaultCameraWindow, resolveCameraWindow, type CameraState } from "./schedule";

export type CameraAdminEvent = { id: string; slug: string; title: string; event_type: string; main_date: string; timezone: string | null; is_published: boolean };

export type CameraAdminData = {
  event: CameraAdminEvent;
  settings: CameraSettings;
  state: CameraState;
  defaultOpensAt: string;
  defaultClosesAt: string;
  opensAt: string;
  closesAt: string;
  totalPhotos: number;
  guests: { id: string; name: string; photos: number }[];
  totalGuests: number;
};

export type AdminPhoto = {
  id: string;
  guestId: string;
  guestName: string;
  takenAt: string;
  hidden: boolean;
  url: string;
  filteredUrl: string | null;
  width: number | null;
  height: number | null;
};

/** Evento del dueño (o de cualquiera si es super admin). Null si no le pertenece. */
async function ownedEvent(eventId: string, ownerId: string, superAdmin: boolean): Promise<CameraAdminEvent | null> {
  const supabase = superAdmin ? createServiceClient() : await createClient();
  let q = supabase.from("events").select("id, slug, title, event_type, main_date, timezone, is_published").eq("id", eventId);
  if (!superAdmin) q = q.eq("owner_id", ownerId);
  const { data } = await q.maybeSingle();
  return data ?? null;
}

export async function getCameraAdmin(eventId: string, ownerId: string, superAdmin = false): Promise<CameraAdminData | null> {
  const event = await ownedEvent(eventId, ownerId, superAdmin);
  if (!event) return null;

  // Las fotos están en un bucket privado: se leen con el service client después de validar al dueño.
  const svc = createServiceClient();
  const [{ data: row }, { data: guests }, { data: photos }] = await Promise.all([
    svc.from("event_camera_settings").select("enabled, shots_per_person, opens_at, closes_at").eq("event_id", eventId).maybeSingle(),
    svc.from("event_guests").select("id, guest_name").eq("event_id", eventId).order("guest_name"),
    svc.from("event_camera_photos").select("guest_id").eq("event_id", eventId),
  ]);

  const settings = row ?? DEFAULT_CAMERA_SETTINGS;
  const def = defaultCameraWindow(event.main_date, event.timezone);
  const win = resolveCameraWindow(settings, event);
  const counts = new Map<string, number>();
  for (const p of photos ?? []) counts.set(p.guest_id, (counts.get(p.guest_id) ?? 0) + 1);

  return {
    event,
    settings,
    state: cameraState(settings.enabled, win),
    defaultOpensAt: def.opensAt.toISOString(),
    defaultClosesAt: def.closesAt.toISOString(),
    opensAt: win.opensAt.toISOString(),
    closesAt: win.closesAt.toISOString(),
    totalPhotos: photos?.length ?? 0,
    guests: (guests ?? [])
      .map((g) => ({ id: g.id, name: g.guest_name, photos: counts.get(g.id) ?? 0 }))
      .filter((g) => g.photos > 0)
      .sort((a, b) => b.photos - a.photos),
    totalGuests: guests?.length ?? 0,
  };
}

export async function saveCameraSettings(eventId: string, ownerId: string, superAdmin: boolean, input: CameraSettings) {
  if (!(await ownedEvent(eventId, ownerId, superAdmin))) return { ok: false as const, status: 404 };
  const { error } = await createServiceClient()
    .from("event_camera_settings")
    .upsert({ event_id: eventId, ...input }, { onConflict: "event_id" });
  return error ? { ok: false as const, status: 400 } : { ok: true as const };
}

/** Página de fotos con URLs firmadas, en orden de toma. */
export async function listCameraPhotos(
  eventId: string,
  ownerId: string,
  superAdmin: boolean,
  opts: { offset: number; limit: number; guestId?: string | null },
): Promise<{ photos: AdminPhoto[]; total: number } | null> {
  if (!(await ownedEvent(eventId, ownerId, superAdmin))) return null;
  const svc = createServiceClient();

  let q = svc
    .from("event_camera_photos")
    .select("id, guest_id, taken_at, hidden, storage_path, filtered_path, width, height, guest:event_guests(guest_name)", { count: "exact" })
    .eq("event_id", eventId)
    .order("taken_at")
    .range(opts.offset, opts.offset + opts.limit - 1);
  if (opts.guestId) q = q.eq("guest_id", opts.guestId);
  const { data, count } = await q;
  const rows = data ?? [];
  if (rows.length === 0) return { photos: [], total: count ?? 0 };

  const paths = rows.flatMap((r) => (r.filtered_path ? [r.storage_path, r.filtered_path] : [r.storage_path]));
  const { data: signed } = await svc.storage.from(CAMERA_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return {
    total: count ?? rows.length,
    photos: rows.map((r) => {
      const guest = r.guest as { guest_name: string } | { guest_name: string }[] | null;
      const guestName = (Array.isArray(guest) ? guest[0]?.guest_name : guest?.guest_name) ?? "Invitado";
      return {
        id: r.id,
        guestId: r.guest_id,
        guestName,
        takenAt: r.taken_at,
        hidden: r.hidden,
        url: urlOf.get(r.storage_path) ?? "",
        filteredUrl: r.filtered_path ? (urlOf.get(r.filtered_path) ?? null) : null,
        width: r.width,
        height: r.height,
      };
    }),
  };
}

export async function updateCameraPhoto(eventId: string, photoId: string, ownerId: string, superAdmin: boolean, hidden: boolean) {
  if (!(await ownedEvent(eventId, ownerId, superAdmin))) return false;
  const { error } = await createServiceClient().from("event_camera_photos").update({ hidden }).eq("id", photoId).eq("event_id", eventId);
  return !error;
}

export async function deleteCameraPhoto(eventId: string, photoId: string, ownerId: string, superAdmin: boolean) {
  if (!(await ownedEvent(eventId, ownerId, superAdmin))) return false;
  const svc = createServiceClient();
  const { data } = await svc
    .from("event_camera_photos")
    .select("storage_path, filtered_path")
    .eq("id", photoId)
    .eq("event_id", eventId)
    .maybeSingle();
  if (!data) return false;
  const { error } = await svc.from("event_camera_photos").delete().eq("id", photoId);
  if (error) return false;
  await svc.storage.from(CAMERA_BUCKET).remove([data.storage_path, ...(data.filtered_path ? [data.filtered_path] : [])]);
  return true;
}
