import type { GiftRegistryConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: GiftRegistryConfig; ctx: RenderContext };

export function GiftRegistryBlock({ config }: Props) {
  const items = config.items ?? [];
  if (items.length === 0) return null;

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        {(config.title || "Mesa de regalos").trim().toLowerCase() !== "regalos" ? <p className="inv-label mb-1">Regalos</p> : null}
        <h2 className="inv-heading mb-3 text-[2rem] sm:text-[2.4rem]">{config.title || "Mesa de regalos"}</h2>
        <p className="inv-soft mx-auto mb-6 max-w-md text-lg">Si quieres hacernos un regalo, aquí están nuestras mesas.</p>
        <div className="flex flex-wrap justify-center gap-3">
          {items.map((item, i) => (
            <a key={i} href={item.url} target="_blank" rel="noreferrer" className="inv-button">
              {item.name}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
