import type { SubeventsConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { buildGoogleCalendarLink } from "@/features/calendar/buildCalendarLinks";
import { formatEventWeekdayLong } from "@/lib/dates";
import { BlockTitle } from "./ui";

type Props = { config: SubeventsConfig; ctx: RenderContext };

export function SubeventsBlock({ config, ctx }: Props) {
  const items = (config.items ?? []).filter((it) => it.name || it.starts_at);
  if (items.length === 0) return null;

  return (
    <section className="inv-section !max-w-4xl">
      {config.title ? (
        <div className="text-center">
          <BlockTitle>{config.title}</BlockTitle>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        {items.map((item, i) => {
          const details = [item.location_label, item.address].filter(Boolean).join(" · ");
          return (
            <article key={i} className="inv-sheet flex flex-col text-center">
              {item.emoji ? <p className="mb-2 text-2xl leading-none">{item.emoji}</p> : null}
              <h3 className="inv-heading text-[1.75rem]">{item.name}</h3>

              {item.starts_at ? (
                <p className="inv-label mt-1 first-letter:uppercase">{formatEventWeekdayLong(item.starts_at, ctx.event.timezone)} hrs</p>
              ) : null}

              {item.location_label ? <p className="mt-4 text-lg font-[520]">{item.location_label}</p> : null}
              {item.address ? <p className="inv-soft mt-1 leading-relaxed">{item.address}</p> : null}

              {item.dress_code ? (
                <p className="inv-soft mt-3 text-sm">
                  Vestimenta: <span className="text-[var(--inv-ink)]">{item.dress_code}</span>
                </p>
              ) : null}

              <div className="mt-auto flex flex-wrap justify-center gap-x-6 pt-5">
                {item.starts_at ? (
                  <a
                    href={buildGoogleCalendarLink({
                      title: item.name,
                      startIso: item.starts_at,
                      endIso: item.ends_at ?? undefined,
                      details: item.dress_code ? `Vestimenta: ${item.dress_code}` : undefined,
                      location: details || undefined,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inv-link"
                  >
                    Agendar
                  </a>
                ) : null}
                {item.maps_url || item.address ? (
                  <a
                    href={item.maps_url || `https://maps.google.com/maps?q=${encodeURIComponent(item.address ?? "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inv-link"
                  >
                    Cómo llegar
                  </a>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
