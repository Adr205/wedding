import { NextResponse } from "next/server";
import { arrivalSchema, parseCheckinCode, publicGuests } from "./reception";
import { listReceptionGuests, setArrival } from "./server";

/**
 * Registra una llegada (por QR o desde la lista) y devuelve la lista al día.
 * Por QR se marca a todas las personas de la invitación; desde la lista, las que se elijan.
 */
export async function handleArrival(eventId: string, body: unknown) {
  const parsed = arrivalSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Datos inválidos" }, { status: 422 });

  const guests = await listReceptionGuests(eventId);
  let guestId: string;
  let arrived: number;

  if ("code" in parsed.data) {
    const code = parseCheckinCode(parsed.data.code);
    const guest = code ? guests.find((g) => g.checkinToken === code) : undefined;
    if (!guest) {
      return NextResponse.json({ ok: false, code: "unknown", message: "Este QR no es de esta invitación" }, { status: 404 });
    }
    if (guest.arrived > 0) {
      return NextResponse.json({ ok: true, already: true, guest: publicGuests([guest])[0], guests: publicGuests(guests) });
    }
    guestId = guest.id;
    arrived = guest.expected;
  } else {
    guestId = parsed.data.guestId;
    arrived = parsed.data.arrived;
    if (!guests.some((g) => g.id === guestId)) {
      return NextResponse.json({ ok: false, message: "Invitado no encontrado" }, { status: 404 });
    }
  }

  if (!(await setArrival(eventId, guestId, arrived))) {
    return NextResponse.json({ ok: false, message: "No se pudo registrar la llegada" }, { status: 500 });
  }
  const fresh = await listReceptionGuests(eventId);
  const guest = fresh.find((g) => g.id === guestId)!;
  return NextResponse.json({ ok: true, already: false, guest: publicGuests([guest])[0], guests: publicGuests(fresh) });
}
