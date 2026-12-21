import { getThemeByKey } from "@/features/themes/registry";
import type { FullInvitation } from "@/features/invitation/types";
import { resolveBackgroundUrl } from "@/features/themes/backgrounds";
import { buildFontUrl } from "@/features/themes/fonts";
import { buildCalendarTitle, buildGoogleCalendarLink } from "@/features/calendar/buildCalendarLinks";
import { BlockRenderer, type RenderContext } from "@/features/invitation/components/BlockRenderer";
import { DividerBlock } from "@/features/invitation/components/blocks/DividerBlock";
import { EnvelopeGate } from "@/features/invitation/components/EnvelopeCover";
import { instrumentSans } from "@/features/landing/fonts";
import { CameraLauncher } from "@/features/camera/components/CameraLauncher";
import { InvitationMusic } from "@/features/invitation/components/InvitationMusic";
import { mergeEnvelope } from "@/features/invitation/types/envelope";
import "@/features/invitation/invitation.css";

type InvitationRendererProps = {
  invitation: FullInvitation;
};

export function InvitationRenderer({ invitation }: InvitationRendererProps) {
  const theme = getThemeByKey(invitation.theme.theme_key);
  const bgUrl = resolveBackgroundUrl(
    invitation.theme.background_image_url,
    invitation.theme.default_background_key,
  );
  const fontKey =
    (invitation.theme.typography as Record<string, string> | undefined)?.heading ??
    "Great Vibes";
  const fontFamily = `'${fontKey}', Georgia, serif`;
  const envelopeFontKey =
    invitation.theme.block_config?.envelope?.font_key?.trim() || fontKey;

  // Palette color overrides
  const palette = invitation.theme.palette as Record<string, string> | undefined;
  const textColor = palette?.text || undefined;
  const cardBg = palette?.card_bg || undefined;

  const ctx: RenderContext = {
    event: invitation.event,
    theme: invitation.theme,
    themeObj: theme,
    fontKey,
    fontFamily,
    rsvp: invitation.rsvp,
    invitation,
    textColor,
    cardBg,
  };

  const visibleBlocks = [...invitation.blocks]
    .filter((b) => b.enabled)
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <EnvelopeGate
      config={invitation.theme.block_config?.envelope}
      event={invitation.event}
      fallbackFontKey={fontKey}
    >
      <main
        data-theme={theme.key}
        className={`inv ${instrumentSans.variable} relative isolate min-h-screen`}
        style={
          {
            ...(bgUrl
              ? {
                  backgroundImage: `url(${bgUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  // Sin background-attachment:fixed: rompe el scroll en Safari/iOS.
                }
              : {}),
            "--inv-heading": fontFamily,
            // Colores que el usuario sobrescribe en el editor
            ...(textColor ? { "--inv-ink": textColor, "--inv-soft": textColor } : {}),
            ...(cardBg ? { "--inv-sheet": cardBg, "--inv-card": cardBg } : {}),
          } as React.CSSProperties
        }
      >
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={buildFontUrl(fontKey)} />
        {envelopeFontKey !== fontKey ? (
          // eslint-disable-next-line @next/next/no-page-custom-font
          <link rel="stylesheet" href={buildFontUrl(envelopeFontKey)} />
        ) : null}

        {bgUrl ? <div className={theme.overlayClassName} aria-hidden /> : null}

        {visibleBlocks.map((block) => (
          <BlockRenderer
            key={block.id ?? `${block.block_type}-${block.display_order}`}
            block={block}
            ctx={ctx}
          />
        ))}

        {/* ── Cierre: siempre visible ───────────────────────── */}
        <footer className="inv-section pb-16 text-center">
          <DividerBlock config={{ style: "ornament" }} />
          <a
            href={buildGoogleCalendarLink({
              title: buildCalendarTitle(invitation.event.title, invitation.event.event_type),
              startIso: invitation.event.main_date,
              details: `Invitación a ${buildCalendarTitle(invitation.event.title, invitation.event.event_type)}`,
              location: undefined,
            })}
            target="_blank"
            rel="noreferrer"
            className="inv-button mt-2"
          >
            Guardar la fecha en mi calendario
          </a>
          <p className="mt-12 text-xs inv-soft">Hecha con AvCenter</p>
        </footer>

        {/* Cámara de invitados: solo con link personal y mientras está abierta o ya revelada */}
        <CameraLauncher slug={invitation.event.slug} />
        {invitation.theme.music_url ? (
          <InvitationMusic
            src={invitation.theme.music_url}
            title={invitation.theme.music_title ?? null}
            hasEnvelope={mergeEnvelope(invitation.theme.block_config?.envelope).enabled}
          />
        ) : null}
      </main>
    </EnvelopeGate>
  );
}
