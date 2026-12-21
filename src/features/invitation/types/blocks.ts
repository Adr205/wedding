export type BlockType =
  | "hero"
  | "countdown"
  | "quote"
  | "text"
  | "photo"
  | "gallery"
  | "schedule"
  | "location"
  | "hotels"
  | "parents"
  | "kids_policy"
  | "rsvp"
  | "divider"
  | "dress_code"
  | "gift_registry"
  | "gift_envelopes"
  | "video"
  | "subevents"
  | "guestbook"
  | "guest_gallery"
  | "grid"
  | "flex";

export type BlockAnimation = "none" | "fade" | "slide-up" | "slide-left" | "slide-right" | "zoom";

// ── Per-block config shapes ─────────────────────────────────────────────────

export type HeroConfig = { show_date_pill?: boolean };

export type CountdownConfig = { style?: "numbers" | "minimal"; label?: string };

export type QuoteConfig = { text: string; author?: string };

export type TextConfig = {
  heading: string;
  body: string;
  alignment?: "left" | "center" | "right";
};

export type PhotoConfig = {
  image_url: string;
  caption?: string;
  display?: "full-width" | "contained";
  height?: "sm" | "md" | "lg";
};

export type GalleryImage = { image_url: string; caption?: string | null };

export type GalleryConfig = {
  images: GalleryImage[];
  layout?: "grid" | "carousel";
  columns?: 1 | 2 | 3 | 4;
};

export type ScheduleItem = {
  title: string;
  starts_at: string;
  ends_at?: string | null;
  details?: string | null;
};

export type ScheduleConfig = { title?: string; items: ScheduleItem[] };

export type LocationConfig = {
  label: string;
  address: string;
  maps_url?: string | null;
  starts_at?: string | null;
  show_map?: boolean;
};

export type HotelItem = {
  name: string;
  address: string;
  url?: string;
  discount_code?: string;
};

export type HotelsConfig = {
  title?: string;
  message?: string;
  items: HotelItem[];
};

export type ParentsConfig = {
  title?: string;
  bride_label?: string;
  bride_parent_1?: string;
  bride_parent_2?: string;
  groom_label?: string;
  groom_parent_1?: string;
  groom_parent_2?: string;
};

export type KidsPolicyConfig = {
  title?: string;
  allowed: boolean;
  message?: string;
};

export type RsvpConfig = { title?: string; subtitle?: string };

export type DividerConfig = { style?: "ornament" | "line" | "dots" };

export const DEFAULT_DRESS_CODE_NOTE =
  "Te pedimos respetar el código indicado para acompañar la ocasión con elegancia. Elige un atuendo acorde al estilo de la celebración.";

export type DressCodeConfig = {
  title?: string;
  description: string;
  colors?: string[];
  note?: string;
};

export type GiftItem = { name: string; url: string };

export type GiftRegistryConfig = { title?: string; items: GiftItem[] };

export const DEFAULT_GIFT_ENVELOPES_MESSAGE =
  "El mejor regalo es compartir este día con ustedes. Si desean obsequiarnos algo, con mucho cariño recibiremos su detalle en sobre el día de la celebración.";

export type GiftEnvelopesConfig = {
  title?: string;
  message?: string;
};

export type VideoConfig = {
  url: string;
  title?: string;
  aspect?: "16:9" | "4:3" | "1:1";
};

export type SubEventItem = {
  name: string;
  emoji?: string;
  starts_at: string;
  ends_at?: string | null;
  location_label?: string;
  address?: string;
  maps_url?: string | null;
  dress_code?: string;
};

export type SubeventsConfig = { title?: string; items: SubEventItem[] };

export type GuestbookConfig = { title?: string; subtitle?: string };

export type GuestGalleryConfig = { title?: string; subtitle?: string };

export type ContainerConfig = {
  layout: "grid" | "flex";
  title?: string;
  columns?: 2 | 3 | 4;
  gap?: "sm" | "md" | "lg";
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between";
  children: PageBlock[];
};

// ── PageBlock ───────────────────────────────────────────────────────────────

export type PageBlock = {
  id?: string;
  block_type: BlockType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config: Record<string, any>;
  display_order: number;
  enabled: boolean;
  animation?: BlockAnimation;
};

// ── UI labels ───────────────────────────────────────────────────────────────

export const BLOCK_LABELS: Record<BlockType, string> = {
  hero: "Portada",
  countdown: "Cuenta regresiva",
  quote: "Frase",
  text: "Texto",
  photo: "Foto",
  gallery: "Galería",
  schedule: "Itinerario",
  location: "Ubicación",
  hotels: "Hoteles",
  parents: "Padres",
  kids_policy: "Niños",
  rsvp: "Confirmación de asistencia",
  divider: "Separador",
  dress_code: "Vestimenta",
  gift_registry: "Mesa de regalos",
  gift_envelopes: "Lluvia de sobres",
  video: "Video",
  subevents: "Celebraciones",
  guestbook: "Libro de mensajes",
  guest_gallery: "Fotos de los invitados",
  grid: "Columnas",
  flex: "Fila",
};

/** Grupos del selector "Agregar sección" del editor. */
export const BLOCK_GROUPS: { label: string; types: BlockType[] }[] = [
  { label: "Portada y textos", types: ["hero", "text", "quote", "countdown", "divider"] },
  { label: "Fotos y video", types: ["photo", "gallery", "video", "guest_gallery"] },
  { label: "El día", types: ["subevents", "schedule", "location", "hotels", "dress_code", "kids_policy", "parents"] },
  { label: "Regalos", types: ["gift_registry", "gift_envelopes"] },
  { label: "Invitados", types: ["rsvp", "guestbook"] },
  { label: "Acomodo", types: ["grid", "flex"] },
];

/** Una línea que explica cada sección en el selector. */
export const BLOCK_HINTS: Record<BlockType, string> = {
  hero: "Nombres, fecha y hora",
  countdown: "Días, horas y minutos que faltan",
  quote: "Una frase con autor",
  text: "Título y párrafo",
  photo: "Una foto con pie",
  gallery: "Varias fotos en cuadrícula o carrusel",
  schedule: "Horario del día",
  location: "Dirección y mapa",
  hotels: "Hoteles y códigos de descuento",
  parents: "Nombres de los padres",
  kids_policy: "Si pueden ir niños",
  rsvp: "Formulario para confirmar",
  divider: "Adorno entre secciones",
  dress_code: "Código y colores a evitar",
  gift_registry: "Enlaces a tiendas",
  gift_envelopes: "Regalo en efectivo el día",
  video: "YouTube o Vimeo",
  subevents: "Civil, religiosa y recepción",
  guestbook: "Mensajes de los invitados",
  guest_gallery: "Los invitados suben fotos",
  grid: "Agrupa secciones en columnas",
  flex: "Agrupa secciones en una fila",
};

export const ADDABLE_BLOCK_TYPES: BlockType[] = [
  "hero",
  "text",
  "quote",
  "photo",
  "gallery",
  "video",
  "schedule",
  "subevents",
  "location",
  "hotels",
  "parents",
  "kids_policy",
  "countdown",
  "divider",
  "dress_code",
  "gift_registry",
  "gift_envelopes",
  "guestbook",
  "guest_gallery",
  "rsvp",
  "grid",
  "flex",
];

export const ANIMATION_LABELS: Record<BlockAnimation, string> = {
  none: "Sin animación",
  fade: "Aparecer (fade)",
  "slide-up": "Subir",
  "slide-left": "Desde la derecha",
  "slide-right": "Desde la izquierda",
  zoom: "Zoom",
};

// Block types that can be children inside a container (no nesting containers)
export const CHILD_BLOCK_TYPES: BlockType[] = [
  "text", "quote", "photo", "gallery", "video",
  "schedule", "subevents", "location", "hotels", "parents", "kids_policy", "countdown", "divider",
  "dress_code", "gift_registry", "gift_envelopes", "guestbook", "guest_gallery", "rsvp",
];
