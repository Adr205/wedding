import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import type { GuestPerson, QuestionInput, RsvpQuestion } from "./questions";

export const AUDIO_BUCKET = "event-audio";

export type OwnedEvent = {
  id: string;
  slug: string;
  title: string;
  honoree_names: string;
  event_type: string;
  is_published: boolean;
  timezone: string | null;
};

/** Evento del dueño (o de cualquiera si es super admin). Null si no le pertenece. */
export async function ownedEvent(eventId: string, ownerId: string, superAdmin: boolean): Promise<OwnedEvent | null> {
  const supabase = superAdmin ? createServiceClient() : await createClient();
  let q = supabase.from("events").select("id, slug, title, honoree_names, event_type, is_published, timezone").eq("id", eventId);
  if (!superAdmin) q = q.eq("owner_id", ownerId);
  const { data } = await q.maybeSingle();
  return data ?? null;
}

// ── Preguntas ───────────────────────────────────────────────────────────────

export async function listQuestions(eventId: string): Promise<RsvpQuestion[]> {
  const { data } = await createServiceClient()
    .from("event_rsvp_questions")
    .select("id, label, kind, options, required")
    .eq("event_id", eventId)
    .order("display_order");
  return (data as RsvpQuestion[] | null) ?? [];
}

/** Reemplaza la lista de preguntas. Las que siguen conservan su id (y sus respuestas). */
export async function saveQuestions(eventId: string, input: QuestionInput[]): Promise<RsvpQuestion[] | null> {
  const svc = createServiceClient();
  const current = await listQuestions(eventId);
  const keep = new Set(input.map((q) => q.id).filter(Boolean) as string[]);
  const removed = current.filter((q) => !keep.has(q.id)).map((q) => q.id);
  if (removed.length) {
    const { error } = await svc.from("event_rsvp_questions").delete().in("id", removed).eq("event_id", eventId);
    if (error) return null;
  }
  const known = new Set(current.map((q) => q.id));
  const rows = input.map((q, i) => ({
    ...(q.id && known.has(q.id) ? { id: q.id } : {}),
    event_id: eventId,
    label: q.label,
    kind: q.kind,
    options: q.kind === "choice" ? q.options : [],
    required: q.required,
    display_order: i,
  }));
  const updates = rows.filter((r) => "id" in r);
  const inserts = rows.filter((r) => !("id" in r));
  if (updates.length) {
    const { error } = await svc.from("event_rsvp_questions").upsert(updates);
    if (error) return null;
  }
  if (inserts.length) {
    const { error } = await svc.from("event_rsvp_questions").insert(inserts);
    if (error) return null;
  }
  return listQuestions(eventId);
}

// ── Personas y respuestas ───────────────────────────────────────────────────

export async function listPeople(guestId: string): Promise<GuestPerson[]> {
  const { data } = await createServiceClient()
    .from("event_guest_people")
    .select("position, name, answers")
    .eq("guest_id", guestId)
    .order("position");
  return (data as GuestPerson[] | null) ?? [];
}

/** Guarda quiénes vienen y sus respuestas, reemplazando lo anterior. */
export async function savePeople(eventId: string, guestId: string, people: GuestPerson[]) {
  const svc = createServiceClient();
  const { error: delError } = await svc.from("event_guest_people").delete().eq("guest_id", guestId);
  if (delError) return false;
  if (!people.length) return true;
  const { error } = await svc
    .from("event_guest_people")
    .insert(people.map((p) => ({ event_id: eventId, guest_id: guestId, position: p.position, name: p.name, answers: p.answers })));
  return !error;
}

// ── Ajustes: recordatorio y recepción ───────────────────────────────────────

export type GuestSettings = { reminder_template: string | null; reception_token: string; reception_enabled: boolean };

export async function getGuestSettings(eventId: string): Promise<GuestSettings> {
  const svc = createServiceClient();
  const { data } = await svc
    .from("event_guest_settings")
    .select("reminder_template, reception_token, reception_enabled")
    .eq("event_id", eventId)
    .maybeSingle();
  if (data) return data;
  // Se crea al primer uso para que el link de recepción tenga su token.
  const { data: created } = await svc
    .from("event_guest_settings")
    .upsert({ event_id: eventId }, { onConflict: "event_id", ignoreDuplicates: false })
    .select("reminder_template, reception_token, reception_enabled")
    .single();
  return created ?? { reminder_template: null, reception_token: "", reception_enabled: false };
}

export async function updateGuestSettings(
  eventId: string,
  patch: Partial<{ reminder_template: string | null; reception_enabled: boolean; rotate_token: boolean }>,
): Promise<GuestSettings | null> {
  await getGuestSettings(eventId);
  const row: Record<string, unknown> = {};
  if (patch.reminder_template !== undefined) row.reminder_template = patch.reminder_template?.trim() || null;
  if (patch.reception_enabled !== undefined) row.reception_enabled = patch.reception_enabled;
  if (patch.rotate_token) row.reception_token = crypto.randomUUID();
  const { data, error } = await createServiceClient()
    .from("event_guest_settings")
    .update(row)
    .eq("event_id", eventId)
    .select("reminder_template, reception_token, reception_enabled")
    .single();
  return error ? null : data;
}

// ── Recepción (llegada) ─────────────────────────────────────────────────────

export type ReceptionGuest = {
  id: string;
  name: string;
  expected: number;
  status: "pending" | "confirmed" | "declined";
  table: string | null;
  arrived: number;
  checkedInAt: string | null;
  people: string[];
  checkinToken: string;
};

export type ReceptionEvent = { id: string; title: string; honoree_names: string };

/** Evento por el token del link de recepción, solo si está activo. */
export async function receptionByToken(token: string): Promise<ReceptionEvent | null> {
  const { data } = await createServiceClient()
    .from("event_guest_settings")
    .select("reception_enabled, event:events(id, title, honoree_names)")
    .eq("reception_token", token)
    .maybeSingle();
  if (!data?.reception_enabled) return null;
  const event = (Array.isArray(data.event) ? data.event[0] : data.event) as ReceptionEvent | null;
  return event ?? null;
}

export async function listReceptionGuests(eventId: string): Promise<ReceptionGuest[]> {
  const svc = createServiceClient();
  const [{ data: guests }, { data: people }] = await Promise.all([
    svc
      .from("event_guests")
      .select("id, guest_name, plus_ones, confirmation_status, arrived_count, checked_in_at, checkin_token, table:event_tables(name)")
      .eq("event_id", eventId)
      .order("guest_name"),
    svc.from("event_guest_people").select("guest_id, position, name").eq("event_id", eventId).order("position"),
  ]);
  const names = new Map<string, string[]>();
  for (const p of people ?? []) names.set(p.guest_id, [...(names.get(p.guest_id) ?? []), p.name]);
  return (guests ?? []).map((g) => {
    const table = g.table as { name: string } | { name: string }[] | null;
    return {
      id: g.id,
      name: g.guest_name,
      expected: g.confirmation_status === "confirmed" ? 1 + (g.plus_ones ?? 0) : 1,
      status: g.confirmation_status,
      table: Array.isArray(table) ? (table[0]?.name ?? null) : (table?.name ?? null),
      arrived: g.arrived_count ?? 0,
      checkedInAt: g.checked_in_at,
      people: names.get(g.id) ?? [],
      checkinToken: g.checkin_token,
    };
  });
}

/** Marca cuántas personas de la invitación llegaron (0 deshace la llegada). */
export async function setArrival(eventId: string, guestId: string, arrived: number) {
  const { data, error } = await createServiceClient()
    .from("event_guests")
    .update({ arrived_count: arrived, checked_in_at: arrived > 0 ? new Date().toISOString() : null })
    .eq("id", guestId)
    .eq("event_id", eventId)
    .select("id")
    .maybeSingle();
  return !error && Boolean(data);
}

// ── Respuestas para el panel y el CSV ───────────────────────────────────────

export type AnswerRow = {
  guestId: string;
  guestName: string;
  group: string | null;
  table: string | null;
  respondedAt: string | null;
  people: GuestPerson[];
};

/** Invitados que confirmaron, con quién viene y qué contestó cada persona. */
export async function listAnswers(eventId: string): Promise<AnswerRow[]> {
  const svc = createServiceClient();
  const [{ data: guests }, { data: people }] = await Promise.all([
    svc
      .from("event_guests")
      .select("id, guest_name, group_label, responded_at, plus_ones, table:event_tables(name)")
      .eq("event_id", eventId)
      .eq("confirmation_status", "confirmed")
      .order("guest_name"),
    svc.from("event_guest_people").select("guest_id, position, name, answers").eq("event_id", eventId).order("position"),
  ]);
  const byGuest = new Map<string, GuestPerson[]>();
  for (const p of people ?? []) {
    byGuest.set(p.guest_id, [...(byGuest.get(p.guest_id) ?? []), { position: p.position, name: p.name, answers: p.answers ?? {} }]);
  }
  return (guests ?? []).map((g) => {
    const table = g.table as { name: string } | { name: string }[] | null;
    const saved = byGuest.get(g.id);
    // Quien confirmó antes de que hubiera preguntas no tiene fichas: se muestra el titular y sus acompañantes sin nombre.
    const fallback: GuestPerson[] = Array.from({ length: 1 + (g.plus_ones ?? 0) }, (_, i) => ({
      position: i,
      name: i === 0 ? g.guest_name : `Acompañante ${i}`,
      answers: {},
    }));
    return {
      guestId: g.id,
      guestName: g.guest_name,
      group: g.group_label,
      table: Array.isArray(table) ? (table[0]?.name ?? null) : (table?.name ?? null),
      respondedAt: g.responded_at,
      people: saved?.length ? saved : fallback,
    };
  });
}
