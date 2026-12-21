import { NextResponse } from "next/server";
import { deleteCameraPhoto, updateCameraPhoto } from "@/features/camera/admin";
import { isUuid } from "@/features/camera/server";
import { requireApiUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type RouteContext = { params: Promise<{ id: string; photoId: string }> };

/** Oculta o muestra una foto (ocultas no aparecen en el rollo del invitado). */
export async function PATCH(request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  const { id, photoId } = await context.params;
  const body = (await request.json().catch(() => null)) as { hidden?: unknown } | null;
  if (!isUuid(photoId) || typeof body?.hidden !== "boolean") return NextResponse.json({ message: "Datos inválidos" }, { status: 422 });

  const ok = await updateCameraPhoto(id, photoId, user.id, isSuperAdmin(await getMyRole(user.id)), body.hidden);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "No se pudo actualizar" }, { status: 400 });
}

export async function DELETE(_: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  const { id, photoId } = await context.params;
  if (!isUuid(photoId)) return NextResponse.json({ message: "Datos inválidos" }, { status: 422 });

  const ok = await deleteCameraPhoto(id, photoId, user.id, isSuperAdmin(await getMyRole(user.id)));
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "No se pudo eliminar" }, { status: 400 });
}
