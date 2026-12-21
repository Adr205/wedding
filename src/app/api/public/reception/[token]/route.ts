import { NextResponse } from "next/server";
import { handleArrival } from "@/features/guests/arrivals";
import { publicGuests } from "@/features/guests/reception";
import { listReceptionGuests, receptionByToken } from "@/features/guests/server";
import { isUuid } from "@/features/camera/server";

type RouteContext = { params: Promise<{ token: string }> };

async function eventFor(context: RouteContext) {
  const { token } = await context.params;
  return isUuid(token) ? receptionByToken(token) : null;
}

const closed = () =>
  NextResponse.json({ ok: false, message: "Este link de recepción no está activo" }, { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(_: Request, context: RouteContext) {
  const event = await eventFor(context);
  if (!event) return closed();
  return NextResponse.json(
    { ok: true, guests: publicGuests(await listReceptionGuests(event.id)) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request, context: RouteContext) {
  const event = await eventFor(context);
  if (!event) return closed();
  return handleArrival(event.id, await request.json().catch(() => null));
}
