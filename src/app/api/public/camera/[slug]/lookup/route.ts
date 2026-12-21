import { NextResponse } from "next/server";
import { findGuestByName, getCameraContext } from "@/features/camera/server";

type RouteContext = { params: Promise<{ slug: string }> };

/** QR de mesa: el invitado escribe su nombre y recibe su token de cámara si está en la lista. */
export async function POST(request: Request, context: RouteContext) {
  const { slug } = await context.params;

  let body: { name?: unknown; website?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Cuerpo inválido" }, { status: 400 });
  }
  // Campo trampa para bots
  if (body.website) return NextResponse.json({ ok: false, reason: "none" });

  const name = typeof body.name === "string" ? body.name.slice(0, 120) : "";
  const ctx = await getCameraContext(slug);
  if (!ctx || ctx.state === "disabled") return NextResponse.json({ ok: false, reason: "disabled" }, { status: 404 });

  const result = await findGuestByName(ctx, name);
  if (result === "none" || result === "many") return NextResponse.json({ ok: false, reason: result });
  return NextResponse.json({ ok: true, token: result.cameraToken, name: result.name });
}
