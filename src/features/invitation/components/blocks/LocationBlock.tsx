import type { LocationConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { formatEventWeekdayShort } from "@/lib/dates";

function buildMapsLink(address: string, mapsUrl?: string | null): string {
  if (mapsUrl) return mapsUrl;
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&hl=es`;
}

function buildMapsEmbedUrl(address: string, mapsUrl?: string | null): string {
  if (mapsUrl?.includes("maps/embed")) return mapsUrl;
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed&hl=es`;
}

type Props = { config: LocationConfig; ctx: RenderContext };

export function LocationBlock({ config, ctx }: Props) {
  if (!config.label && !config.address) return null;

  const showMap = config.show_map === true;
  const mapsHref =
    config.address || config.maps_url
      ? buildMapsLink(config.address || config.label, config.maps_url)
      : null;

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        <p className="inv-label mb-1">Dónde</p>

        {config.label ? (
          <h3 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-3">
            {config.label}
          </h3>
        ) : null}

        {config.address ? (
          <p className="inv-soft text-lg leading-relaxed max-w-md mx-auto">
            {config.address}
          </p>
        ) : null}

        {config.starts_at ? (
          <p className="inv-label mt-2 first-letter:uppercase">
            {formatEventWeekdayShort(config.starts_at, ctx.event.timezone)}
          </p>
        ) : null}

        {mapsHref ? (
          <a
            href={mapsHref}
            target="_blank"
            rel="noreferrer"
            className="inv-button mt-7"
          >
            Abrir en Maps
          </a>
        ) : null}

        {showMap && config.address ? (
          <div className="inv-photo relative mt-8 h-48 sm:h-56">
            <iframe
              src={buildMapsEmbedUrl(config.address, config.maps_url)}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={`Mapa: ${config.label}`}
              className="absolute inset-0"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
