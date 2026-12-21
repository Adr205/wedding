import { NextResponse } from "next/server";
import { eventForApi } from "@/features/guests/auth";
import { handleArrival } from "@/features/guests/arrivals";
import { publicGuests } from "@/features/guests/reception";
import { listReceptionGuests } from "@/features/guests/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ ok: true, guests: publicGuests(await listReceptionGuests(auth.event.id)) });
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await eventForApi((await context.params).id);
  if ("error" in auth) return auth.error;
  return handleArrival(auth.event.id, await request.json().catch(() => null));
}
