import { NextResponse } from "next/server";
import { listCameraPhotos } from "@/features/camera/admin";
import { isUuid } from "@/features/camera/server";
import { requireApiUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";

type RouteContext = { params: Promise<{ id: string }> };

/** Fotos de la cámara de invitados, por páginas (máximo 200 por llamada). */
export async function GET(request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ message: "No autorizado" }, { status: 401 });
  const { id } = await context.params;

  const url = new URL(request.url);
  const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 60));
  const guest = url.searchParams.get("guest");

  const result = await listCameraPhotos(id, user.id, isSuperAdmin(await getMyRole(user.id)), {
    offset,
    limit,
    guestId: isUuid(guest) ? guest : null,
  });
  if (!result) return NextResponse.json({ message: "No encontrado" }, { status: 404 });
  return NextResponse.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
}
