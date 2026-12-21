import { createServiceClient } from "@/lib/supabase/serviceClient";
import { sanitizeSlugParam } from "@/lib/slug";
import { cameraShotLimit, cameraState, cameraTitle, resolveCameraWindow, type CameraState } from "./schedule";

export const CAMERA_BUCKET = "camera-photos";
/** Vigencia de las URLs firmadas para ver fotos. */
export const SIGNED_URL_SECONDS = 60 * 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export type CameraEvent = {
  id: string;
  slug: string;
  title: string;
  event_type: string;
  honoree_names: string | null;
  main_date: string;
  timezone: string | null;
};

export type CameraSettings = {
  enabled: boolean;
  shots_per_person: number;
  opens_at: string | null;
  closes_at: string | null;
};

export const DEFAULT_CAMERA_SETTINGS: CameraSettings = {
  enabled: false,
  shots_per_person: 20,
  opens_at: null,
  closes_at: null,
};

export type CameraContext = {
  event: CameraEvent;
  settings: CameraSettings;
  state: CameraState;
  opensAt: string;
  closesAt: string;
  title: string;
};

export type CameraGuest = {
  id: string;
  name: string;
  /** Token que usa la pantalla de la cámara (el de la cámara, no el de la invitación). */
  cameraToken: string;
  limit: number;
  used: number;
};

/** Evento publicado con sus ajustes de cámara y su estado actual. */
export async function getCameraContext(slug: string): Promise<CameraContext | null> {
  // Evento y ajustes en una sola consulta: cada foto pasa por aquí dos veces.
  const { data } = await createServiceClient()
    .from("events")
    .select("id, slug, title, event_type, honoree_names, main_date, timezone, camera:event_camera_settings(enabled, shots_per_person, opens_at, closes_at)")
    .ilike("slug", sanitizeSlugParam(slug))
    .eq("is_published", true)
    .maybeSingle();
  if (!data) return null;

  const { camera, ...event } = data;
  const row = (Array.isArray(camera) ? camera[0] : camera) as CameraSettings | null | undefined;
  const settings: CameraSettings = row ?? DEFAULT_CAMERA_SETTINGS;
  const window = resolveCameraWindow(settings, event);

  return {
    event,
    settings,
    state: cameraState(settings.enabled, window),
    opensAt: window.opensAt.toISOString(),
    closesAt: window.closesAt.toISOString(),
    title: cameraTitle(event.event_type),
  };
}

/** Invitado por su token de invitación (link personal) o por su token de cámara (QR de mesa). */
export async function getCameraGuest(ctx: CameraContext, token: string): Promise<CameraGuest | null> {
  if (!isUuid(token)) return null;
  // Invitado y su última foto en una sola consulta.
  const { data: guest } = await createServiceClient()
    .from("event_guests")
    .select("id, guest_name, camera_token, confirmation_status, plus_ones, last:event_camera_photos(shot_no)")
    .eq("event_id", ctx.event.id)
    .or(`invite_token.eq.${token},camera_token.eq.${token}`)
    .order("shot_no", { referencedTable: "event_camera_photos", ascending: false })
    .limit(1, { referencedTable: "event_camera_photos" })
    .maybeSingle();
  if (!guest) return null;
  const last = (guest.last as { shot_no: number }[] | null)?.[0];

  return {
    id: guest.id,
    name: guest.guest_name,
    cameraToken: guest.camera_token,
    limit: cameraShotLimit(ctx.settings.shots_per_person, guest),
    used: last?.shot_no ?? 0,
  };
}

/** Quita acentos, signos y espacios de más para comparar nombres. */
export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Busca a un invitado por el nombre que escribió en el QR de mesa.
 * Coincide si todas las palabras escritas (mínimo dos) están en el nombre de la lista.
 * Solo responde si hay exactamente una coincidencia: así no se revela la lista.
 */
export async function findGuestByName(ctx: CameraContext, typed: string): Promise<{ cameraToken: string; name: string } | "none" | "many"> {
  const words = normalizeName(typed).split(" ").filter((w) => w.length > 1);
  if (words.length < 2) return "none";

  const supabase = createServiceClient();
  const { data } = await supabase.from("event_guests").select("guest_name, camera_token").eq("event_id", ctx.event.id);

  const matches = (data ?? []).filter((g) => {
    const name = normalizeName(g.guest_name).split(" ");
    return words.every((w) => name.includes(w));
  });
  if (matches.length === 0) return "none";
  if (matches.length > 1) return "many";
  return { cameraToken: matches[0].camera_token, name: matches[0].guest_name };
}

export type RevealedPhoto = { id: string; url: string; filteredUrl: string | null; takenAt: string };

/** Fotos de un invitado con URLs firmadas, para cuando ya se reveló el rollo. */
export async function listGuestPhotos(guestId: string): Promise<RevealedPhoto[]> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("event_camera_photos")
    .select("id, storage_path, filtered_path, taken_at")
    .eq("guest_id", guestId)
    .eq("hidden", false)
    .order("taken_at");
  const rows = data ?? [];
  if (rows.length === 0) return [];

  const paths = rows.flatMap((r) => (r.filtered_path ? [r.storage_path, r.filtered_path] : [r.storage_path]));
  const { data: signed } = await supabase.storage.from(CAMERA_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return rows.map((r) => ({
    id: r.id,
    url: urlOf.get(r.storage_path) ?? "",
    filteredUrl: r.filtered_path ? (urlOf.get(r.filtered_path) ?? null) : null,
    takenAt: r.taken_at,
  }));
}
