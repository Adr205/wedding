import { RSVPForm } from "@/features/rsvp/RSVPForm";
import type { RsvpConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: RsvpConfig; ctx: RenderContext };

export function RsvpBlock({ config, ctx }: Props) {
  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        <p className="inv-label mb-1">Confirmación</p>
        <h2 className="inv-heading text-[2rem] sm:text-[2.4rem]">{config.title || "¿Nos acompañas?"}</h2>
        <p className="inv-soft mx-auto mb-7 mt-3 max-w-sm text-lg">
          {config.subtitle || "Tu lugar es importante para nosotros."}
        </p>
        <RSVPForm
          slug={ctx.event.slug}
          ctaClassName={ctx.themeObj.ctaClassName}
          headingFont={ctx.fontKey}
          questions={ctx.invitation.questions ?? []}
        />
      </div>
    </section>
  );
}
