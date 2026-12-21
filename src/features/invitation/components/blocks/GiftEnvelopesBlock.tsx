import {
  DEFAULT_GIFT_ENVELOPES_MESSAGE,
  type GiftEnvelopesConfig,
} from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: GiftEnvelopesConfig; ctx: RenderContext };

function EnvelopeIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 80 56"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="4" y="8" width="72" height="44" rx="3" />
      <path d="M4 14 L40 36 L76 14" />
      <path d="M4 52 L30 30" opacity="0.35" />
      <path d="M76 52 L50 30" opacity="0.35" />
    </svg>
  );
}

export function GiftEnvelopesBlock({ config }: Props) {
  const message = (config.message ?? DEFAULT_GIFT_ENVELOPES_MESSAGE).trim();

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        {(config.title || "Mesa de regalos").trim().toLowerCase() !== "regalos" ? <p className="inv-label mb-1">Regalos</p> : null}

        <h3 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-5">
          {config.title || "Mesa de regalos"}
        </h3>

        <div className="inv-accent mx-auto mb-6 flex justify-center">
          <EnvelopeIcon className="h-12 w-[4.5rem] sm:h-14 sm:w-20" />
        </div>

        {message ? (
          <p className="inv-soft text-lg leading-relaxed max-w-md mx-auto whitespace-pre-line">
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
