import { CountdownTimer } from "@/features/invitation/components/CountdownTimer";
import type { CountdownConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: CountdownConfig; ctx: RenderContext };

export function CountdownBlock({ ctx }: Props) {
  return (
    <section className="inv-section text-center">
      <CountdownTimer targetDate={ctx.event.main_date} />
    </section>
  );
}
