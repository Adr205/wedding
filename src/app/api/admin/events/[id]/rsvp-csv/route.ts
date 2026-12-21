import { eventForApi } from "@/features/guests/auth";
import { listQuestions } from "@/features/guests/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";

function escapeCsv(value: string | number | null | undefined): string {
  let str = String(value ?? "");
  // Evita que Excel ejecute fórmulas escritas por un invitado (un teléfono "+52…" se deja igual).
  if (/^(=|@|[+-](?!\d))/.test(str)) str = `'${str}`;
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const STATUS: Record<string, string> = { pending: "Pendiente", confirmed: "Confirmado", declined: "No asistirá" };

/** Una fila por persona: el titular y cada acompañante con sus respuestas. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await eventForApi((await params).id);
  if ("error" in auth) return new Response(auth.error.status === 401 ? "No autorizado" : "Evento no encontrado", { status: auth.error.status });
  const { event } = auth;

  const svc = createServiceClient();
  const [questions, { data: guests }, { data: people }] = await Promise.all([
    listQuestions(event.id),
    svc
      .from("event_guests")
      .select("id, guest_name, guest_phone, group_label, plus_ones, confirmation_status, responded_at, created_at, arrived_count, table:event_tables(name)")
      .eq("event_id", event.id)
      .order("created_at", { ascending: true }),
    svc.from("event_guest_people").select("guest_id, position, name, answers").eq("event_id", event.id).order("position"),
  ]);

  const byGuest = new Map<string, { position: number; name: string; answers: Record<string, string> }[]>();
  for (const p of people ?? []) byGuest.set(p.guest_id, [...(byGuest.get(p.guest_id) ?? []), p]);

  const headers = [
    "Invitación",
    "Persona",
    "Titular o acompañante",
    "Teléfono",
    "Grupo",
    "Mesa",
    "Estado",
    "Personas en la invitación",
    "Llegaron",
    "Fecha de respuesta",
    ...questions.map((q) => q.label),
  ];

  const lines = [headers.map(escapeCsv).join(",")];
  for (const g of guests ?? []) {
    const table = g.table as { name: string } | { name: string }[] | null;
    const tableName = Array.isArray(table) ? (table[0]?.name ?? "") : (table?.name ?? "");
    const confirmed = g.confirmation_status === "confirmed";
    const saved = byGuest.get(g.id) ?? [];
    const rows = confirmed && saved.length ? saved : [{ position: 0, name: g.guest_name, answers: {} as Record<string, string> }];
    for (const p of rows) {
      lines.push(
        [
          g.guest_name,
          p.name,
          p.position === 0 ? "Titular" : "Acompañante",
          p.position === 0 ? g.guest_phone : "",
          g.group_label,
          tableName,
          STATUS[g.confirmation_status] ?? g.confirmation_status,
          confirmed ? 1 + (g.plus_ones ?? 0) : 0,
          p.position === 0 ? g.arrived_count : "",
          g.responded_at
            ? new Date(g.responded_at).toLocaleString("es-MX", { timeZone: event.timezone ?? "America/Mexico_City" })
            : "",
          ...questions.map((q) => p.answers[q.id] ?? ""),
        ]
          .map(escapeCsv)
          .join(","),
      );
    }
  }

  // BOM para que Excel lea bien los acentos.
  return new Response(`﻿${lines.join("\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="respuestas-${event.slug}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
