import type { GuestbookConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { GuestbookForm } from "@/features/guestbook/GuestbookForm";

type Props = { config: GuestbookConfig; ctx: RenderContext };

export function GuestbookBlock({ config, ctx }: Props) {
  const messages = ctx.invitation.messages ?? [];

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        {(config.title || "Libro de mensajes").trim().toLowerCase() !== "mensajes" ? <p className="inv-label mb-1">Mensajes</p> : null}

        <h2 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-2">
          {config.title || "Libro de mensajes"}
        </h2>
        <p className="inv-soft text-lg mb-8 max-w-md mx-auto">
          {config.subtitle || "Déjanos unas palabras para recordar este día."}
        </p>

        <GuestbookForm slug={ctx.event.slug} ctaClassName={ctx.themeObj.ctaClassName} />

        {messages.length > 0 ? (
          <div className="mt-8 grid gap-3 sm:grid-cols-2 text-left">
            {messages.map((m) => (
              <article
                key={m.id}
                className="border-l-2 border-[color-mix(in_srgb,var(--inv-accent)_55%,transparent)] py-1 pl-4"
              >
                <p className="inv-heading text-[1.2rem] italic leading-snug">“{m.body}”</p>
                <p className="inv-soft mt-2 text-sm">— {m.author_name}</p>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
