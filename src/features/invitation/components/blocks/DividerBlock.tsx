import type { DividerConfig } from "@/features/invitation/types/blocks";
import { Ornament } from "./ui";

type Props = { config: DividerConfig };

export function DividerBlock({ config }: Props) {
  const style = config.style ?? "ornament";

  if (style === "line") {
    return (
      <div className="mx-auto my-4 max-w-xs px-6">
        <span className="inv-rule" />
      </div>
    );
  }

  if (style === "dots") {
    return (
      <div className="my-4 flex items-center justify-center gap-2.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="inv-accent size-1.5 rounded-full bg-current opacity-70" />
        ))}
      </div>
    );
  }

  return <Ornament className="my-4" />;
}
