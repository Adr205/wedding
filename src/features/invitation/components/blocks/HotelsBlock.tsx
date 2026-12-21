import type { HotelsConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: HotelsConfig; ctx: RenderContext };

export function HotelsBlock({ config }: Props) {
  const items = (config.items ?? []).filter((item) => item.name || item.address);
  if (items.length === 0) return null;

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        {(config.title || "Hoteles").trim().toLowerCase() !== "hospedaje" ? <p className="inv-label mb-1">Hospedaje</p> : null}

        <h3 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-3">
          {config.title || "Hoteles"}
        </h3>

        {config.message?.trim() ? (
          <p className="inv-soft text-lg leading-relaxed max-w-md mx-auto mb-8 whitespace-pre-line">
            {config.message.trim()}
          </p>
        ) : (
          <div className="mb-8" />
        )}

        <div className="space-y-8">
          {items.map((item, i) => (
            <article key={i} className={i > 0 ? "pt-8 border-t border-[color-mix(in_srgb,var(--inv-accent)_30%,transparent)]" : ""}>
              {item.name ? (
                <h4 className="inv-heading text-[1.6rem] mb-1">
                  {item.name}
                </h4>
              ) : null}

              {item.address ? (
                <p className="inv-soft text-lg leading-relaxed max-w-md mx-auto">
                  {item.address}
                </p>
              ) : null}

              {item.discount_code ? (
                <p className="inv-soft mt-4 text-sm">
                  Código de descuento
                  <span className="mt-1 block font-mono text-base text-[var(--inv-ink)]">
                    {item.discount_code}
                  </span>
                </p>
              ) : null}

              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inv-link mt-3"
                >
                  Ver el hotel
                </a>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
