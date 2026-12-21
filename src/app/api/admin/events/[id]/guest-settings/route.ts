import { NextResponse } from "next/server";
import { z } from "zod";
import { eventForApi } from "@/features/guests/auth";
import { getGuestSettings, updateGuestSettings } from "@/features/guests/server";

type RouteContext = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  reminder_template: z.string().max(1000).nullable().optional(),
  reception_enabled: z.boolean().optional(),
  rotate_token: z.boolean().optional(),
});

export async function GET(_: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ ok: true, settings: await getGuestSettings(auth.event.id) });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Datos inválidos" }, { status: 422 });
  const settings = await updateGuestSettings(auth.event.id, parsed.data);
  if (!settings) return NextResponse.json({ message: "No se pudo guardar" }, { status: 500 });
  return NextResponse.json({ ok: true, settings });
}
