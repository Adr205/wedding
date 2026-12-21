import { NextResponse } from "next/server";
import { z } from "zod";
import { eventForApi } from "@/features/guests/auth";
import { AUDIO_BUCKET } from "@/features/guests/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";

type RouteContext = { params: Promise<{ id: string }> };

const MAX_BYTES = 15 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
};

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sign"), type: z.string(), size: z.number().int().positive() }),
  z.object({ action: z.literal("save"), path: z.string().min(1).max(200), title: z.string().trim().max(120).default("") }),
]);

/** Ruta del archivo dentro del bucket a partir de su URL pública. */
function pathFromUrl(url: string | null | undefined, eventId: string) {
  const marker = `/${AUDIO_BUCKET}/`;
  const i = url?.indexOf(marker) ?? -1;
  if (!url || i < 0) return null;
  const path = decodeURIComponent(url.slice(i + marker.length));
  return path.startsWith(`${eventId}/`) ? path : null;
}

async function setMusic(eventId: string, music: { music_url: string | null; music_title: string | null }) {
  const svc = createServiceClient();
  const { data } = await svc.from("event_themes").update(music).eq("event_id", eventId).select("event_id");
  if (data?.length) return true;
  const { error } = await svc.from("event_themes").insert({ event_id: eventId, theme_key: "elegant", ...music });
  return !error;
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  const eventId = auth.event.id;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Datos inválidos" }, { status: 422 });
  const svc = createServiceClient();
  const storage = svc.storage.from(AUDIO_BUCKET);

  if (parsed.data.action === "sign") {
    const ext = TYPES[parsed.data.type];
    if (!ext) return NextResponse.json({ message: "Sube un archivo MP3 o M4A" }, { status: 422 });
    if (parsed.data.size > MAX_BYTES) return NextResponse.json({ message: "La canción pesa más de 15 MB" }, { status: 422 });
    const path = `${eventId}/${crypto.randomUUID()}.${ext}`;
    const { data, error } = await storage.createSignedUploadUrl(path);
    if (error || !data) return NextResponse.json({ message: "No se pudo preparar la subida" }, { status: 500 });
    return NextResponse.json({ ok: true, path, token: data.token });
  }

  // save: el archivo ya está en el bucket; se vuelve la canción de la invitación.
  const { path, title } = parsed.data;
  if (!path.startsWith(`${eventId}/`) || path.includes("..")) {
    return NextResponse.json({ message: "Archivo inválido" }, { status: 422 });
  }
  const { data: exists } = await storage.exists(path);
  if (!exists) return NextResponse.json({ message: "No encontramos la canción subida" }, { status: 404 });

  const { data: theme } = await svc.from("event_themes").select("music_url").eq("event_id", eventId).maybeSingle();
  const url = storage.getPublicUrl(path).data.publicUrl;
  if (!(await setMusic(eventId, { music_url: url, music_title: title || null }))) {
    return NextResponse.json({ message: "No se pudo guardar la canción" }, { status: 500 });
  }
  const old = pathFromUrl(theme?.music_url, eventId);
  if (old && old !== path) await storage.remove([old]);
  return NextResponse.json({ ok: true, music_url: url, music_title: title || null });
}

export async function DELETE(_: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  const eventId = auth.event.id;
  const svc = createServiceClient();
  const { data: theme } = await svc.from("event_themes").select("music_url").eq("event_id", eventId).maybeSingle();
  if (!(await setMusic(eventId, { music_url: null, music_title: null }))) {
    return NextResponse.json({ message: "No se pudo quitar la canción" }, { status: 500 });
  }
  const old = pathFromUrl(theme?.music_url, eventId);
  if (old) await svc.storage.from(AUDIO_BUCKET).remove([old]);
  return NextResponse.json({ ok: true });
}
