import type { TextConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";
import { BlockTitle } from "./ui";

type Props = { config: TextConfig; ctx: RenderContext };

export function TextBlock({ config }: Props) {
  const align = config.alignment ?? "center";
  const alignClass = align === "left" ? "text-left" : align === "right" ? "text-right" : "text-center";

  return (
    <section className={`inv-section ${alignClass}`}>
      {config.heading ? <BlockTitle size="sm">{config.heading}</BlockTitle> : null}
      {config.body ? <p className="inv-soft whitespace-pre-line text-lg leading-relaxed">{config.body}</p> : null}
    </section>
  );
}
