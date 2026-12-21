import type { ParentsConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: ParentsConfig; ctx: RenderContext };

function namesOf(first?: string, second?: string) {
  return [first, second].map((n) => n?.trim()).filter(Boolean) as string[];
}

export function ParentsBlock({ config }: Props) {
  const brideNames = namesOf(config.bride_parent_1, config.bride_parent_2);
  const groomNames = namesOf(config.groom_parent_1, config.groom_parent_2);
  if (brideNames.length === 0 && groomNames.length === 0) return null;

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">

        <h3 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-10">
          {config.title || "Con la bendición de"}
        </h3>

        <div className={brideNames.length > 0 && groomNames.length > 0 ? "grid gap-10 sm:grid-cols-2 sm:gap-8" : "max-w-xs mx-auto"}>
          {brideNames.length > 0 ? (
            <div>
              <p className="inv-label mb-2">
                {config.bride_label || "Padres de la novia"}
              </p>
              {brideNames.map((name, i) => (
                <p key={`bride-${i}`} className="inv-heading text-[1.45rem] leading-snug">
                  {name}
                </p>
              ))}
            </div>
          ) : null}

          {groomNames.length > 0 ? (
            <div>
              <p className="inv-label mb-2">
                {config.groom_label || "Padres del novio"}
              </p>
              {groomNames.map((name, i) => (
                <p key={`groom-${i}`} className="inv-heading text-[1.45rem] leading-snug">
                  {name}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
