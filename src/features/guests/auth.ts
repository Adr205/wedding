import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/requireUser";
import { getMyRole, isSuperAdmin } from "@/lib/auth/getRole";
import { ownedEvent, type OwnedEvent } from "./server";

/** Usuario con sesión y dueño del evento; si no, la respuesta de error lista para devolver. */
export async function eventForApi(eventId: string): Promise<{ event: OwnedEvent } | { error: NextResponse }> {
  const user = await requireApiUser();
  if (!user) return { error: NextResponse.json({ message: "No autorizado" }, { status: 401 }) };
  const event = await ownedEvent(eventId, user.id, isSuperAdmin(await getMyRole(user.id)));
  if (!event) return { error: NextResponse.json({ message: "No encontrado" }, { status: 404 }) };
  return { event };
}
