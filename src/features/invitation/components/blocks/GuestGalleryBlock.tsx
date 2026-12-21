import type { GuestGalleryConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { GuestGalleryUploader } from "@/features/guestgallery/GuestGalleryUploader";

type Props = { config: GuestGalleryConfig; ctx: RenderContext };

export function GuestGalleryBlock({ config, ctx }: Props) {
  const uploads = ctx.invitation.uploads ?? [];

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        <p className="inv-label mb-1">Fotos de los invitados</p>

        <h2 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-2">
          {config.title || "Comparte tus fotos"}
        </h2>
        <p className="inv-soft text-lg mb-8 max-w-md mx-auto">
          {config.subtitle || "Sube las fotos que tomaste para que todos las revivan."}
        </p>

        <GuestGalleryUploader slug={ctx.event.slug} ctaClassName={ctx.themeObj.ctaClassName} />

        {uploads.length > 0 ? (
          <div className="mt-8 columns-2 sm:columns-3 gap-3 [&>*]:mb-3 text-left">
            {uploads.map((u) => (
              <figure key={u.id} className="inv-photo break-inside-avoid">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={u.image_url}
                  alt={u.uploader_name ? `Foto de ${u.uploader_name}` : "Foto de invitado"}
                  loading="lazy"
                  className="w-full h-auto object-cover"
                />
                {u.uploader_name ? (
                  <figcaption className="inv-soft px-1 py-1 text-xs">{u.uploader_name}</figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
