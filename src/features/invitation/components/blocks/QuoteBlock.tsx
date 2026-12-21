import type { QuoteConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: QuoteConfig; ctx: RenderContext };

export function QuoteBlock({ config }: Props) {
  if (!config.text) return null;
  return (
    <section className="inv-section text-center">
      <blockquote>
        <p className="inv-heading text-[1.7rem] italic leading-snug sm:text-[2.1rem]">&ldquo;{config.text}&rdquo;</p>
        {config.author ? <footer className="inv-soft mt-5 text-base">— {config.author}</footer> : null}
      </blockquote>
    </section>
  );
}
