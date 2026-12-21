import type { KidsPolicyConfig } from "@/features/invitation/types/blocks";
import type { RenderContext } from "@/features/invitation/components/BlockRenderer";

type Props = { config: KidsPolicyConfig; ctx: RenderContext };

const DEFAULT_ALLOWED =
  "Los niños son bienvenidos a celebrar con nosotros.";
const DEFAULT_NOT_ALLOWED =
  "Con mucho cariño, les pedimos que esta celebración sea solo para adultos.";

export function KidsPolicyBlock({ config }: Props) {
  const allowed = config.allowed !== false;
  const message = (config.message || (allowed ? DEFAULT_ALLOWED : DEFAULT_NOT_ALLOWED)).trim();

  return (
    <section className="inv-section text-center">
      <div className="inv-sheet">
        <p className="inv-label mb-1">Sobre los niños</p>

        <h3 className="inv-heading text-[2rem] sm:text-[2.4rem] mb-3">
          {config.title || (allowed ? "Los niños son bienvenidos" : "Evento solo para adultos")}
        </h3>

        <p className="inv-soft text-lg leading-relaxed max-w-md mx-auto whitespace-pre-line">
          {message}
        </p>
      </div>
    </section>
  );
}
