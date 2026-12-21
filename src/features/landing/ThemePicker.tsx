"use client";

import { useEffect, useRef, useState } from "react";
import { availableThemes } from "@/features/themes/registry";

const SHORT_NAMES: Record<string, string> = {
  elegant: "Elegante",
  floral: "Floral",
  golden: "Dorado",
  modern: "Moderno",
};

/** Muestra la misma invitación con cada uno de los temas reales del editor. */
export function ThemePicker() {
  const [key, setKey] = useState(availableThemes[0]!.key);
  const theme = availableThemes.find((t) => t.key === key) ?? availableThemes[0]!;
  const root = useRef<HTMLDivElement>(null);

  // Toda la página toma los colores del tema elegido.
  useEffect(() => {
    const page = root.current?.closest(".lp");
    if (!page) return;
    if (key === "elegant") page.removeAttribute("data-theme");
    else page.setAttribute("data-theme", key);
  }, [key]);

  return (
    <div ref={root} className="grid gap-8 md:grid-cols-[1fr_minmax(0,22rem)] md:items-center md:gap-16">
      <div>
        <h2 className="text-[clamp(2rem,4.2vw,3.5rem)] font-[520] leading-[1.05] text-balance">
          Elige un estilo y míralo en toda la página
        </h2>
        <p className="mt-5 max-w-[38ch] text-lg leading-relaxed text-[var(--ink-soft)]">
          Hay cuatro temas y varias tipografías. Puedes cambiarlos cuando quieras, incluso después de compartir la
          invitación.
        </p>

        <div role="radiogroup" aria-label="Tema de la invitación" className="mt-8 flex flex-wrap gap-2">
          {availableThemes.map((t) => {
            const selected = t.key === key;
            return (
              <button
                key={t.key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setKey(t.key)}
                className={`lp-choice flex min-h-11 items-center gap-2.5 border px-4 py-2 text-base ${
                  selected
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--ink)]/25 hover:border-[var(--ink)]"
                }`}
              >
                <span aria-hidden className={`size-4 rounded-full border border-black/10 ${t.className.split(" ")[0]}`} />
                {SHORT_NAMES[t.key] ?? t.name}
              </button>
            );
          })}
        </div>
      </div>

      <figure>
        <div
          className={`${theme.className} relative overflow-hidden rounded-[28px] px-7 pb-8 pt-10 text-center shadow-[0_30px_60px_-30px_rgba(43,35,32,0.45)]`}
          aria-live="polite"
        >
          <p className="text-xs opacity-60">Nos casamos</p>
          <p className="lp-serif mt-4 text-[2.6rem] leading-[1.05]">Sofía &amp; Alejandro</p>
          <div className="mt-6 flex items-end justify-center gap-3">
            <span className="lp-serif text-5xl font-semibold leading-none">12</span>
            <span className="pb-1 text-left text-sm leading-tight opacity-70">
              junio
              <br />
              2027
            </span>
          </div>
          <div className="mt-7 grid grid-cols-4 gap-2 text-center">
            {[
              ["173", "días"],
              ["21", "horas"],
              ["05", "min"],
              ["44", "seg"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-lg bg-black/5 py-2">
                <p className="lp-serif text-xl font-semibold tabular-nums">{n}</p>
                <p className="text-[0.7rem] opacity-60">{l}</p>
              </div>
            ))}
          </div>
          <span className={`mt-7 inline-block rounded-full px-5 py-2.5 text-sm font-semibold ${theme.ctaClassName}`}>
            Confirmar asistencia
          </span>
        </div>
        <figcaption className="mt-3 text-sm text-[var(--ink-soft)]">
          Vista previa del tema {SHORT_NAMES[theme.key]}. Ejemplo con datos de muestra.
        </figcaption>
      </figure>
    </div>
  );
}
