import type { FullInvitation, EventType } from "@/features/invitation/types";
import type { PageBlock } from "@/features/invitation/types/blocks";
import type { EnvelopeConfig } from "@/features/invitation/types/envelope";

/** Lo que el editor tiene en memoria y necesita la vista previa. */
export type EditorDraft = {
  slug: string;
  event_type: string;
  title: string;
  honoree_names: string;
  main_date: string;
  timezone: string;
  is_published: boolean;
  theme_key: string;
  font_heading: string;
  background_image_url: string | null;
  default_background_key: string | null;
  text_color: string | null;
  card_bg: string | null;
  whatsapp_number: string;
  message_template: string;
  envelope: EnvelopeConfig;
  blocks: PageBlock[];
};

/** Convierte el borrador del editor en la forma que usa InvitationRenderer. */
export function buildPreviewInvitation(draft: EditorDraft, { showEnvelope }: { showEnvelope: boolean }): FullInvitation {
  return {
    event: {
      id: "vista-previa",
      slug: draft.slug || "vista-previa",
      event_type: (["wedding", "xv", "other"].includes(draft.event_type) ? draft.event_type : "other") as EventType,
      title: draft.title || "Sus nombres",
      honoree_names: draft.honoree_names,
      main_date: draft.main_date,
      timezone: draft.timezone,
      is_published: draft.is_published,
    },
    theme: {
      theme_key: draft.theme_key,
      palette: {
        ...(draft.text_color ? { text: draft.text_color } : {}),
        ...(draft.card_bg ? { card_bg: draft.card_bg } : {}),
      },
      typography: { heading: draft.font_heading },
      block_config: { envelope: { ...draft.envelope, enabled: Boolean(draft.envelope.enabled) && showEnvelope } },
      background_image_url: draft.background_image_url,
      default_background_key: draft.default_background_key,
    },
    blocks: draft.blocks.map((block, i) => ({ ...block, display_order: i })),
    rsvp: { whatsapp_number: draft.whatsapp_number, message_template: draft.message_template, enabled: true },
    messages: [],
    uploads: [],
  };
}
