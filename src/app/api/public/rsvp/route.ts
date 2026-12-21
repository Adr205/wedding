import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import { publicRsvpSchema } from "@/lib/validation/guestSchemas";
import { respondWithToken } from "@/features/invitation/data/guestInvite";
import { cleanPeople } from "@/features/guests/questions";
import { listQuestions, savePeople } from "@/features/guests/server";
import { sanitizeSlugParam } from "@/lib/slug";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Cuerpo inválido" }, { status: 400 });
  }

  const parsed = publicRsvpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Datos inválidos", issues: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const { slug, token, name, phone, plus_ones, attending, people, website } = parsed.data;

  // Honeypot: bots fill hidden fields. Pretend success without writing anything.
  if (website) return NextResponse.json({ ok: true });

  const supabase = createServiceClient();
  const { data: event } = await supabase
    .from("events")
    .select("id")
    .ilike("slug", sanitizeSlugParam(slug))
    .eq("is_published", true)
    .maybeSingle();

  if (!event) {
    return NextResponse.json({ ok: false, message: "Evento no encontrado" }, { status: 404 });
  }

  // Quién viene y sus respuestas: se revisa antes de guardar nada.
  const questions = attending ? await listQuestions(event.id) : [];

  // ── Personalized invite: update the pre-loaded guest row ──────────────────
  if (token) {
    const { data: guest } = await supabase
      .from("event_guests")
      .select("max_plus_ones, guest_name, checkin_token")
      .eq("event_id", event.id)
      .eq("invite_token", token)
      .maybeSingle();
    if (!guest) {
      return NextResponse.json({ ok: false, message: "Invitación no válida" }, { status: 404 });
    }
    const count = attending ? 1 + Math.min(Math.max(plus_ones, 0), guest.max_plus_ones ?? 0) : 0;
    const cleaned = cleanPeople(people ?? [], questions, name || guest.guest_name, count);
    if (!cleaned.ok) return NextResponse.json({ ok: false, message: cleaned.message }, { status: 422 });

    const saved = await respondWithToken({ slug, token, name, phone: phone ?? null, plus_ones, attending });
    if (!saved) {
      return NextResponse.json({ ok: false, message: "Invitación no válida" }, { status: 404 });
    }
    if (!(await savePeople(saved.eventId, saved.guestId, cleaned.people))) {
      return NextResponse.json({ ok: false, message: "No se pudieron guardar las respuestas" }, { status: 500 });
    }
    // El QR de llegada se muestra en cuanto confirma.
    return NextResponse.json({ ok: true, checkin_token: attending ? guest.checkin_token : null });
  }

  // ── Open RSVP: insert a new guest row ─────────────────────────────────────
  const count = attending ? 1 + plus_ones : 0;
  const cleaned = cleanPeople(people ?? [], questions, name, count);
  if (!cleaned.ok) return NextResponse.json({ ok: false, message: cleaned.message }, { status: 422 });

  const { data: inserted, error } = await supabase
    .from("event_guests")
    .insert({
      event_id: event.id,
      guest_name: name,
      guest_phone: phone ?? null,
      plus_ones,
      confirmation_status: attending ? "confirmed" : "declined",
      responded_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return NextResponse.json({ ok: false, message: "No se pudo guardar tu confirmación" }, { status: 500 });
  }

  await savePeople(event.id, inserted.id, cleaned.people);
  return NextResponse.json({ ok: true });
}
