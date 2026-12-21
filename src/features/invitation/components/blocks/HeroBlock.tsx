import type { HeroConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { formatEventDay, formatEventMonth, formatEventTime, formatEventYear } from "@/lib/dates";
import { Ornament } from "./ui";

const EVENT_LABEL: Record<string, string> = {
  wedding: "Nos casamos",
  xv: "Mis XV años",
  other: "Te invitamos",
};

type Props = { config: HeroConfig; ctx: RenderContext };

export function HeroBlock({ config, ctx }: Props) {
  const { event, themeObj } = ctx;
  const tz = event.timezone;
  const showDatePill = config.show_date_pill !== false;

  return (
    <header className="relative mx-auto max-w-3xl px-6 pb-12 pt-[clamp(4rem,14vh,7rem)] text-center">
      <p className="inv-label text-[1.25rem]">{EVENT_LABEL[event.event_type] ?? EVENT_LABEL.other}</p>

      <h1 className="inv-heading mt-4 text-[clamp(3rem,13vw,6.5rem)] leading-[1.02]">
        {themeObj.renderHeroTitle(ctx.invitation)}
      </h1>

      {event.honoree_names ? <p className="inv-soft mt-5 text-lg">{event.honoree_names}</p> : null}

      {showDatePill ? (
        <div className="mt-10">
          <div className="mx-auto grid max-w-xs grid-cols-[1fr_auto_1fr] items-center gap-4">
            <p className="inv-heading text-right text-xl capitalize">{formatEventMonth(event.main_date, tz)}</p>
            <p className="inv-heading border-x border-[color-mix(in_srgb,var(--inv-accent)_45%,transparent)] px-5 text-[3.4rem] leading-none tabular-nums">
              {formatEventDay(event.main_date, tz)}
            </p>
            <p className="inv-heading text-left text-xl tabular-nums">{formatEventYear(event.main_date, tz)}</p>
          </div>
          <p className="inv-soft mt-4 text-base">{formatEventTime(event.main_date, tz)} hrs</p>
        </div>
      ) : null}

      <Ornament className="mt-12" />
    </header>
  );
}
