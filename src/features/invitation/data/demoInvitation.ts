import type { FullInvitation } from "@/features/invitation/types";

/**
 * Invitación de ejemplo para /i/demo y la landing.
 *
 * Se usa solo cuando no existe un evento real con slug "demo" en Supabase.
 * Incluye únicamente bloques que no dependen de la base de datos (sin RSVP,
 * libro de mensajes ni galería de invitados, que necesitan un evento real).
 */
export const DEMO_SLUG = "demo";

export const demoInvitation: FullInvitation = {
  event: {
    id: "demo",
    slug: DEMO_SLUG,
    event_type: "wedding",
    title: "Sofía & Alejandro",
    honoree_names: "Invitación de ejemplo",
    main_date: "2027-06-12T23:00:00.000Z",
    timezone: "America/Mexico_City",
    is_published: true,
  },
  theme: {
    theme_key: "elegant",
    typography: { heading: "Cormorant Garamond" },
    block_config: {
      envelope: {
        enabled: true,
        headline: "Nos casamos",
        initials: "S & A",
        names: "Sofía & Alejandro",
        date_label: "12 · 06 · 2027",
        background_color: "#F6F1EA",
        envelope_color: "#EADFCB",
        text_color: "#3B2F2A",
        seal_color: "#B08A4E",
        card_text: "Toca para ver los detalles",
        tag_label: "Save the Date",
        hint: "Toca el sobre para abrir la invitación",
        font_key: "Cormorant Garamond",
        envelope_fill: "color",
      },
    },
    background_image_url: null,
    default_background_key: null,
  },
  blocks: [
    { block_type: "hero", config: { show_date_pill: true }, display_order: 1, enabled: true, animation: "fade" },
    {
      block_type: "quote",
      config: {
        text: "Elegimos este día para empezar todos los demás. Nos encantaría que estuvieras ahí.",
      },
      display_order: 2,
      enabled: true,
      animation: "fade",
    },
    {
      block_type: "countdown",
      config: { style: "numbers", label: "Faltan" },
      display_order: 3,
      enabled: true,
      animation: "slide-up",
    },
    { block_type: "divider", config: { style: "ornament" }, display_order: 4, enabled: true },
    {
      block_type: "subevents",
      config: {
        title: "Celebraciones",
        items: [
          {
            name: "Ceremonia religiosa",
            starts_at: "2027-06-12T23:00:00.000Z",
            location_label: "Parroquia de San Juan Bautista",
            address: "Coyoacán, Ciudad de México",
          },
          {
            name: "Recepción",
            starts_at: "2027-06-13T01:00:00.000Z",
            location_label: "Hacienda Los Laureles",
            address: "Coyoacán, Ciudad de México",
            dress_code: "Formal",
          },
        ],
      },
      display_order: 5,
      enabled: true,
      animation: "slide-up",
    },
    {
      block_type: "schedule",
      config: {
        title: "Itinerario",
        items: [
          { title: "Ceremonia", starts_at: "2027-06-12T23:00:00.000Z" },
          { title: "Cóctel de bienvenida", starts_at: "2027-06-13T00:30:00.000Z" },
          { title: "Cena", starts_at: "2027-06-13T02:00:00.000Z" },
          { title: "Primer baile", starts_at: "2027-06-13T03:30:00.000Z" },
        ],
      },
      display_order: 6,
      enabled: true,
      animation: "slide-up",
    },
    {
      block_type: "dress_code",
      config: {
        title: "Código de vestimenta",
        description: "Formal",
        colors: ["#3B2F2A", "#8A6F5A", "#C9B79C", "#E8DCC8"],
      },
      display_order: 7,
      enabled: true,
      animation: "fade",
    },
    {
      block_type: "kids_policy",
      config: {
        title: "Niños",
        allowed: false,
        message: "Esta celebración será solo para adultos. Gracias por entenderlo.",
      },
      display_order: 8,
      enabled: true,
      animation: "fade",
    },
    {
      block_type: "gift_envelopes",
      config: { title: "Regalos" },
      display_order: 9,
      enabled: true,
      animation: "fade",
    },
  ],
  rsvp: {
    whatsapp_number: "",
    message_template: "",
    enabled: false,
  },
  messages: [],
  uploads: [],
};

export type DemoOverrides = {
  /** Nombres, p. ej. "Sofía & Alejandro" */
  n?: string;
  /** Fecha AAAA-MM-DD */
  d?: string;
  /** Color del sobre, hex sin # */
  e?: string;
  /** "1" para mostrar la invitación ya abierta (sin sobre) */
  open?: string;
};

const isDarkHex = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
};

/** Copia la configuración moviendo cada `starts_at` la cantidad de milisegundos indicada. */
function shiftDates<T>(value: T, ms: number): T {
  if (Array.isArray(value)) return value.map((item) => shiftDates(item, ms)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [
        key,
        key === "starts_at" && typeof v === "string" ? new Date(Date.parse(v) + ms).toISOString() : shiftDates(v, ms),
      ]),
    ) as T;
  }
  return value;
}

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/[<>]/g, "").trim().slice(0, max) : "";

/**
 * Personaliza la invitación de ejemplo con lo que el visitante escribió en la landing.
 * Todo se valida: nombres cortos, fecha AAAA-MM-DD y color hex.
 */
export function buildDemoInvitation(params: DemoOverrides = {}): FullInvitation {
  const names = clean(params.n, 60);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.d ?? "") ? params.d! : "";
  const paper = /^[0-9a-f]{6}$/i.test(params.e ?? "") ? `#${params.e}` : "";
  const open = params.open === "1";

  const base = demoInvitation;
  // Las celebraciones e itinerario se mueven junto con la fecha elegida.
  const shift = date ? Date.parse(`${date}T23:00:00.000Z`) - Date.parse(base.event.main_date) : 0;
  const envelope = base.theme.block_config!.envelope!;
  // 17:00 en Ciudad de México = 23:00 UTC
  const mainDate = date ? `${date}T23:00:00.000Z` : base.event.main_date;
  const [y, m, d] = (date || "2027-06-12").split("-");
  const initials = names
    ? names
        .split(/\s*(?:&|y)\s*/i)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join(" & ")
    : envelope.initials;

  return {
    ...base,
    blocks: shift ? base.blocks.map((block) => ({ ...block, config: shiftDates(block.config, shift) })) : base.blocks,
    event: {
      ...base.event,
      title: names || base.event.title,
      main_date: mainDate,
    },
    theme: {
      ...base.theme,
      block_config: {
        envelope: {
          ...envelope,
          enabled: !open,
          names: names || envelope.names,
          initials,
          date_label: `${d} · ${m} · ${y}`,
          envelope_color: paper || envelope.envelope_color,
          // Sobre oscuro: texto claro para que se lea.
          ...(paper && isDarkHex(paper) ? { text_color: "#F6F1EA", background_color: "#1F1C1A" } : {}),
        },
      },
    },
  };
}
