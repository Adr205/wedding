import { NextResponse } from "next/server";
import { z } from "zod";
import { getCameraAdmin, saveCameraSettings } from "@/features/camera/admin";
import { requireApiUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type RouteContext = { params: Promise<{ id: string }> };

const settingsSchema = z
  .object({
    enabled: z.boolean(),
    shots_per_person: z.number().int().min(1).max(200),
    opens_at: z.string().datetime({ offset: true }).nullable(),
    closes_at: z.string().datetime({ offset: true }).nullable(),
  })
  .refine((s) => !s.opens_at || !s.closes_at || new Date(s.closes_at) > new Date(s.opens_at), {
    message: "El cierre debe ser después de la apertura",
  });

export async function GET(_: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  const { id } = await context.params;
  const data = await getCameraAdmin(id, user.id, isSuperAdmin(await getMyRole(user.id)));
  if (!data) return NextResponse.json({ message: "No encontrado" }, { status: 404 });
  return NextResponse.json({ ok: true, ...data });
}

export async function PUT(request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  const { id } = await context.params;

  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? "Datos inválidos" }, { status: 422 });
  }

  const result = await saveCameraSettings(id, user.id, isSuperAdmin(await getMyRole(user.id)), parsed.data);
  if (!result.ok) return NextResponse.json({ message: "No se pudo guardar" }, { status: result.status });

  const data = await getCameraAdmin(id, user.id, isSuperAdmin(await getMyRole(user.id)));
  return NextResponse.json({ ok: true, ...data });
}
