import {
  DEFAULT_DRESS_CODE_NOTE,
  type DressCodeConfig,
} from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: DressCodeConfig; ctx: RenderContext };

function DressIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="32" cy="10" r="6" />
      <path d="M26 16c0 4 2.5 7 6 7s6-3 6-7" />
      <path d="M22 28l10-5 10 5" />
      <path d="M22 28c-4 6-8 18-10 36h40c-2-18-6-30-10-36" />
      <path d="M32 23v41" opacity="0.35" />
      <path d="M12 64h40" opacity="0.25" />
    </svg>
  );
}

function SuitIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="32" cy="10" r="6" />
      <path d="M20 28l12-7 12 7" />
      <path d="M20 28v48h24V28" />
      <path d="M32 21v28" />
      <path d="M32 49l-8 27M32 49l8 27" />
      <path d="M28 21c0 4 1.5 7 4 7s4-3 4-7" />
      <path d="M20 28l-6 8M44 28l6 8" />
      <path d="M30 55h4" />
    </svg>
  );
}

export function DressCodeBlock({ config }: Props) {
  if (!config.description) return null;
  const colors = config.colors ?? [];
  const note = (config.note ?? DEFAULT_DRESS_CODE_NOTE).trim();

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">

        <p className="inv-label mb-5">Vestimenta</p>
        <div className="inv-accent flex items-end justify-center gap-8 sm:gap-12 mb-8">
          <div className="flex flex-col items-center gap-2">
            <DressIcon className="h-20 w-14 sm:h-24 sm:w-16" />
            <span className="inv-soft text-sm">Damas</span>
          </div>
          <span className="inv-rule !h-16 w-px mb-6" aria-hidden />
          <div className="flex flex-col items-center gap-2">
            <SuitIcon className="h-20 w-14 sm:h-24 sm:w-16" />
            <span className="inv-soft text-sm">Caballeros</span>
          </div>
        </div>

        <h3 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-3">
          {config.title || "Código de vestimenta"}
        </h3>

        <p className="inv-heading text-[1.5rem] italic mb-4">
          {config.description}
        </p>

        {note ? (
          <p className="inv-soft text-lg leading-relaxed max-w-md mx-auto whitespace-pre-line">
            {note}
          </p>
        ) : null}

        {colors.length > 0 ? (
          <div className="mt-8">
            <p className="inv-soft mb-3 text-sm">Por favor, evita estos tonos</p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              {colors.map((color, i) => (
                <span
                  key={i}
                  className="size-9 rounded-full ring-1 ring-black/10 ring-offset-2 ring-offset-[var(--inv-sheet)] inline-block"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
