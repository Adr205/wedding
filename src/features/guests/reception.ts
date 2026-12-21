import { z } from "zod";
import type { ReceptionGuest } from "./server";

/** Lo que manda la recepción: por código del QR o por invitado elegido en la lista. */
export const arrivalSchema = z.union([
  z.object({ code: z.string().trim().min(1).max(80) }),
  z.object({ guestId: z.string().uuid(), arrived: z.number().int().min(0).max(21) }),
]);

/** Acepta "AVC1:<uuid>" o el uuid solo. */
export function parseCheckinCode(raw: string): string | null {
  const value = raw.trim().replace(/^AVC1:/i, "");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}

/** Lista para la recepción, sin los códigos de los QR. */
export function publicGuests(guests: ReceptionGuest[]) {
  return guests.map((g) => {
    const copy: Partial<ReceptionGuest> = { ...g };
    delete copy.checkinToken;
    return copy as PublicReceptionGuest;
  });
}

export type PublicReceptionGuest = Omit<ReceptionGuest, "checkinToken">;

/** Resumen: personas esperadas (confirmadas) y llegadas. */
export function receptionStats(guests: { status: string; expected: number; arrived: number }[]) {
  const confirmed = guests.filter((g) => g.status === "confirmed");
  return {
    expected: confirmed.reduce((s, g) => s + g.expected, 0),
    arrived: guests.reduce((s, g) => s + g.arrived, 0),
    invitations: guests.filter((g) => g.arrived > 0).length,
  };
}
