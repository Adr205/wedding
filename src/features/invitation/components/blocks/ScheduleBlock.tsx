import type { ScheduleConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { formatEventTime } from "@/lib/dates";
import { BlockTitle } from "./ui";

type Props = { config: ScheduleConfig; ctx: RenderContext };

function ChurchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M40 6v10" />
      <path d="M34 11h12" />
      <path d="M28 22h24v10H28z" />
      <path d="M32 22V16h16v6" />
      <path d="M22 32h36v38H22z" />
      <path d="M14 42h8v28h-8zM58 42h8v28h-8z" />
      <path d="M36 70V52h8v18" />
      <circle cx="40" cy="42" r="3" />
      <path d="M40 36v-2" />
    </svg>
  );
}

function RingsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="32" cy="46" r="16" />
      <circle cx="48" cy="46" r="16" />
      <path d="M48 30l3-7 3 3.5 4-5 2 6.5" />
      <path d="M51 23l3 3.5" />
    </svg>
  );
}

function ChampagneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M22 12c1 14 5 22 12 25v28M34 65H22" />
      <path d="M22 12h16s-1 14-8 18c-7-4-8-18-8-18z" />
      <path d="M42 20c1 14 5 22 12 25v28M54 73H42" />
      <path d="M42 20h16s-1 14-8 18c-7-4-8-18-8-18z" />
      <circle cx="58" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="64" cy="18" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="56" cy="20" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const ICONS = [ChurchIcon, RingsIcon, ChampagneIcon] as const;

function Marker() {
  return (
    <span className="inv-accent relative z-[1] flex size-6 shrink-0 items-center justify-center bg-[var(--inv-paper)]" aria-hidden>
      <svg viewBox="0 0 10 10" className="size-2.5">
        <path d="M5 0 L10 5 L5 10 L0 5 Z" fill="currentColor" />
      </svg>
    </span>
  );
}

export function ScheduleBlock({ config, ctx }: Props) {
  const items = config.items ?? [];
  if (items.length === 0) return null;

  return (
    <section className="inv-section !max-w-lg">
      <div className="mb-6 text-center">
        <BlockTitle>{config.title || "Itinerario"}</BlockTitle>
      </div>

      <div className="relative">
        <div
          className="inv-rule pointer-events-none absolute bottom-3 left-1/2 top-3 w-px -translate-x-1/2 !h-auto"
          aria-hidden
        />

        <ol className="relative space-y-10 sm:space-y-14">
          {items.map((item, i) => {
            const Icon = ICONS[i % ICONS.length]!;
            const iconOnLeft = i % 2 === 0;
            const timeLabel = `${formatEventTime(item.starts_at, ctx.event.timezone)} hrs`;

            const textBlock = (
              <div className={iconOnLeft ? "text-left" : "text-right"}>
                <p className="inv-label">{timeLabel}</p>
                <p className="inv-heading mt-0.5 text-[1.35rem] sm:text-[1.55rem]">{item.title}</p>
                {item.details ? <p className="inv-soft mt-1 text-sm leading-relaxed">{item.details}</p> : null}
              </div>
            );

            const iconBlock = (
              <Icon className="inv-accent h-12 w-12 sm:h-[3.75rem] sm:w-[3.75rem]" />
            );

            return (
              <li key={i} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
                <div className="flex justify-end">{iconOnLeft ? iconBlock : textBlock}</div>
                <Marker />
                <div className="flex justify-start">{iconOnLeft ? textBlock : iconBlock}</div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
