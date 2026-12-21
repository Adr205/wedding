import { NextResponse } from "next/server";
import { CAMERA_BUCKET, getCameraContext, getCameraGuest, isUuid } from "@/features/camera/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";

type RouteContext = { params: Promise<{ slug: string }> };

/** Margen para fotos tomadas antes del cierre que se suben después (mala señal en el salón). */
const LATE_UPLOAD_MS = 12 * 3_600_000;

type Body = {
  action?: unknown;
  t?: unknown;
  client_id?: unknown;
  filtered?: unknown;
  taken_at?: unknown;
  width?: unknown;
  height?: unknown;
};

const fail = (status: number, message: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ ok: false, message, ...extra }, { status });

/**
 * Subida de una foto de la cámara de invitados, en dos pasos para no pasar el
 * límite de tamaño de las funciones de Vercel:
 * 1. action "sign": revisa horario y fotos restantes, y entrega URLs firmadas
 *    para que el celular suba directo a Supabase Storage.
 * 2. action "commit": confirma que los archivos llegaron y registra la foto.
 *    El límite se cuenta en la base de datos (camera_register_photo).
 * El client_id lo genera el celular: si un paso se repite, no cuenta doble.
 */
export async function POST(request: Request, context: RouteContext) {
  const { slug } = await context.params;

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Cuerpo inválido");
  }
  const clientId = body.client_id;
  if (!isUuid(clientId) || (body.action !== "sign" && body.action !== "commit")) return fail(422, "Datos inválidos");

  const supabase = createServiceClient();
  // El evento y "¿ya se registró esta foto?" van en paralelo para ahorrar un viaje a la base.
  const [ctx, { data: existing }] = await Promise.all([
    getCameraContext(slug),
    supabase.from("event_camera_photos").select("shot_no, guest_id").eq("client_id", clientId).maybeSingle(),
  ]);
  if (!ctx || ctx.state === "disabled") return fail(404, "La cámara no está activa");
  const guest = await getCameraGuest(ctx, String(body.t ?? ""));
  if (!guest) return fail(404, "Invitado no encontrado");

  const base = `${ctx.event.id}/${guest.id}/${clientId}`;
  const originalPath = `${base}.jpg`;
  const filteredPath = `${base}-film.jpg`;
  const wantsFiltered = body.filtered === true;

  // Si esta foto ya quedó registrada (reintento), se confirma sin gastar otra.
  if (existing && existing.guest_id !== guest.id) return fail(409, "Foto inválida");
  if (existing) return NextResponse.json({ ok: true, done: true, shotNo: existing.shot_no, used: guest.used, limit: guest.limit });

  const now = Date.now();
  const opens = new Date(ctx.opensAt).getTime();
  const closes = new Date(ctx.closesAt).getTime();

  if (body.action === "sign") {
    if (now < opens || now > closes) return fail(403, "La cámara está cerrada", { code: "closed" });
    if (guest.used >= guest.limit) return fail(409, "Ya usaste todas tus fotos", { code: "full", used: guest.used, limit: guest.limit });

    const sign = (path: string) => supabase.storage.from(CAMERA_BUCKET).createSignedUploadUrl(path, { upsert: true });
    const [orig, film] = await Promise.all([sign(originalPath), wantsFiltered ? sign(filteredPath) : Promise.resolve(null)]);
    if (orig.error || film?.error) return fail(500, "No se pudo preparar la subida");

    return NextResponse.json({
      ok: true,
      original: { path: orig.data.path, token: orig.data.token },
      filtered: film?.data ? { path: film.data.path, token: film.data.token } : null,
    });
  }

  // commit
  const takenAt = Math.min(Number(body.taken_at), now);
  if (!Number.isFinite(takenAt) || takenAt < opens || takenAt > closes || now > closes + LATE_UPLOAD_MS) {
    return fail(403, "La cámara está cerrada", { code: "closed" });
  }

  const checks = await Promise.all([
    supabase.storage.from(CAMERA_BUCKET).exists(originalPath),
    wantsFiltered ? supabase.storage.from(CAMERA_BUCKET).exists(filteredPath) : Promise.resolve({ data: true }),
  ]);
  if (!checks[0].data || !checks[1].data) return fail(409, "La foto no terminó de subir", { code: "missing" });

  const { data: shotNo, error } = await supabase.rpc("camera_register_photo", {
    p_event_id: ctx.event.id,
    p_guest_id: guest.id,
    p_client_id: clientId,
    p_limit: guest.limit,
    p_storage_path: originalPath,
    p_filtered_path: wantsFiltered ? filteredPath : null,
    p_width: Number(body.width) || null,
    p_height: Number(body.height) || null,
    p_taken_at: new Date(takenAt).toISOString(),
  });

  if (error) return fail(500, "No se pudo guardar la foto");
  if (shotNo == null) {
    await supabase.storage.from(CAMERA_BUCKET).remove([originalPath, ...(wantsFiltered ? [filteredPath] : [])]);
    return fail(409, "Ya usaste todas tus fotos", { code: "full", used: guest.limit, limit: guest.limit });
  }

  return NextResponse.json({ ok: true, done: true, shotNo, used: Math.max(shotNo, guest.used), limit: guest.limit });
}
