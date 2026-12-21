import { NextResponse } from "next/server";
import { getCameraContext, getCameraGuest, listGuestPhotos } from "@/features/camera/server";

type RouteContext = { params: Promise<{ slug: string }> };

/**
 * Estado de la cámara para un invitado: si está abierta, cuántas fotos le quedan
 * y, cuando ya se reveló el rollo, sus fotos.
 */
export async function GET(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const token = new URL(request.url).searchParams.get("t") ?? "";

  const ctx = await getCameraContext(slug);
  if (!ctx || ctx.state === "disabled") return NextResponse.json({ ok: false }, { status: 404 });

  const guest = await getCameraGuest(ctx, token);
  if (!guest) return NextResponse.json({ ok: false }, { status: 404 });

  const photos = ctx.state === "revealed" ? await listGuestPhotos(guest.id) : [];

  return NextResponse.json(
    {
      ok: true,
      state: ctx.state,
      title: ctx.title,
      opensAt: ctx.opensAt,
      closesAt: ctx.closesAt,
      guestName: guest.name,
      cameraToken: guest.cameraToken,
      limit: guest.limit,
      used: guest.used,
      photos,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
