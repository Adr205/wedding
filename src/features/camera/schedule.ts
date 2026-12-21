import { DEFAULT_EVENT_TZ } from "@/lib/dates";

/** Horas antes del evento en que se abre la cámara por defecto. */
const OPEN_HOURS_BEFORE = 2;
/** Hora local del día siguiente en que se cierra y se revela el rollo. */
const CLOSE_HOUR_NEXT_DAY = 6;

export type CameraState = "disabled" | "before" | "open" | "revealed";

export type CameraWindow = { opensAt: Date; closesAt: Date };

/** Diferencia entre la hora local de `tz` y UTC, en ms, para un instante dado. */
function tzOffsetMs(date: Date, tz: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Instante UTC que corresponde a una hora de reloj en la zona `tz`. */
export function zonedWallTimeToUtc(y: number, m: number, d: number, h: number, min: number, tz: string): Date {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const off = tzOffsetMs(new Date(guess), tz);
  let ts = guess - off;
  const off2 = tzOffsetMs(new Date(ts), tz);
  if (off2 !== off) ts = guess - off2;
  return new Date(ts);
}

/** Fecha de reloj (año, mes, día) de un instante en la zona `tz`. */
function wallDate(date: Date, tz: string) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(date)
    .split("-")
    .map(Number);
  return { y, m, d };
}

/** Horario por defecto: 2 h antes del evento hasta las 6 a. m. del día siguiente. */
export function defaultCameraWindow(mainDate: string, timeZone?: string | null): CameraWindow {
  const tz = timeZone?.trim() || DEFAULT_EVENT_TZ;
  const start = new Date(mainDate);
  const { y, m, d } = wallDate(start, tz);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return {
    opensAt: new Date(start.getTime() - OPEN_HOURS_BEFORE * 3_600_000),
    closesAt: zonedWallTimeToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), CLOSE_HOUR_NEXT_DAY, 0, tz),
  };
}

export function resolveCameraWindow(
  settings: { opens_at: string | null; closes_at: string | null },
  event: { main_date: string; timezone: string | null },
): CameraWindow {
  const fallback = defaultCameraWindow(event.main_date, event.timezone);
  return {
    opensAt: settings.opens_at ? new Date(settings.opens_at) : fallback.opensAt,
    closesAt: settings.closes_at ? new Date(settings.closes_at) : fallback.closesAt,
  };
}

export function cameraState(enabled: boolean, window: CameraWindow, now = new Date()): CameraState {
  if (!enabled) return "disabled";
  if (now < window.opensAt) return "before";
  if (now < window.closesAt) return "open";
  return "revealed";
}

/** "Cámara de la boda", "Cámara de la fiesta"… según el tipo de evento. */
export function cameraTitle(eventType: string | null | undefined): string {
  if (eventType === "wedding") return "Cámara de la boda";
  if (eventType === "xv") return "Cámara de la fiesta";
  return "Cámara del evento";
}

/** Fotos de un invitado: un rollo para él y uno por cada acompañante confirmado. */
export function cameraShotLimit(
  shotsPerPerson: number,
  guest: { confirmation_status: string; plus_ones: number | null },
): number {
  const companions = guest.confirmation_status === "confirmed" ? Math.max(guest.plus_ones ?? 0, 0) : 0;
  return shotsPerPerson * (1 + companions);
}
