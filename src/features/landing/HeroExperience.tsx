"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, type MotionValue } from "framer-motion";
import { useRange } from "./useRange";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cormorant } from "./fonts";

const EnvelopeScene = dynamic(() => import("@/features/envelope3d/EnvelopeScene"), { ssr: false, loading: () => null });

// Colores de muestra para el papel del sobre (en el editor se elige cualquier color).
const PAPERS = [
  { name: "Marfil", hex: "#eadfcb" },
  { name: "Rubor", hex: "#ecd5cf" },
  { name: "Salvia", hex: "#d3dbc8" },
  { name: "Azul noche", hex: "#3a4257" },
];

const CREATE_HREF = "/admin/login";

function initialsOf(names: string) {
  const parts = names.split(/\s*(?:&|\by\b)\s*/i).filter(Boolean).slice(0, 2);
  return parts.map((p) => p.trim().charAt(0).toUpperCase()).join(" & ") || "S & A";
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

let webgl: boolean | undefined;
function supportsWebGL() {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noopSubscribe = () => () => {};

/** Frase que ocupa la columna de texto durante un tramo del scroll. */
function Caption({ progress, range, children }: { progress: MotionValue<number>; range: [number, number, number, number]; children: React.ReactNode }) {
  const opacity = useRange(progress, range, [0, 1, 1, 0]);
  const y = useRange(progress, range, [20, 0, 0, -20]);
  return (
    <motion.p
      style={{ opacity, y }}
      aria-hidden
      className="lp-serif pointer-events-none absolute inset-x-0 top-0 text-[clamp(2.1rem,4.4vw,4rem)] leading-[1.05] text-balance"
    >
      {children}
    </motion.p>
  );
}

export function HeroExperience() {
  const [names, setNames] = useState("Sofía & Alejandro");
  const [date, setDate] = useState("2027-06-12");
  const [paper, setPaper] = useState(PAPERS[0]!.hex);
  const [active, setActive] = useState(true);
  // El 3D tarda en descargarse (three.js); mientras tanto se ve el sobre fijo.
  const [sceneReady, setSceneReady] = useState(false);
  const reduce = usePrefersReducedMotion();
  const id = useId();

  const section = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    progressRef.current = v;
  });

  // 3D solo con WebGL y sin preferencia de movimiento reducido. En el servidor: "pending".
  const hasWebGL = useSyncExternalStore(noopSubscribe, supportsWebGL, () => null);
  const mode = hasWebGL === null ? "pending" : !reduce && hasWebGL ? "3d" : "static";

  // La escena deja de dibujar cuando la apertura sale de pantalla.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActive(!!entry?.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const shownNames = names.trim() || "Sofía & Alejandro";
  const dateLabel = formatDate(date) || "12 de junio de 2027";
  const initials = useMemo(() => initialsOf(shownNames), [shownNames]);
  const demoHref = `/i/demo?${new URLSearchParams({ n: shownNames, d: date, e: paper.slice(1) })}`;

  const introOpacity = useRange(scrollYProgress, [0, 0.08], [1, 0]);
  const introY = useRange(scrollYProgress, [0, 0.08], [0, -24]);
  const introEvents = useRange(scrollYProgress, [0, 0.05, 0.051], ["auto", "auto", "none"]);
  const endOpacity = useRange(scrollYProgress, [0.84, 0.94], [0, 1]);
  const endY = useRange(scrollYProgress, [0.84, 0.94], [20, 0]);
  const endEvents = useRange(scrollYProgress, [0.89, 0.9], ["none", "auto"]);

  const form = (
    <form className="mt-7 grid max-w-md gap-4" onSubmit={(e) => e.preventDefault()} aria-label="Personaliza el ejemplo">
      <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
        <label className="grid gap-1.5 text-sm text-[var(--ink-soft)]">
          Sus nombres
          <input
            value={names}
            onChange={(e) => setNames(e.target.value.slice(0, 40))}
            className="min-h-12 border border-[var(--ink)]/25 bg-white/70 px-3.5 text-lg text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="grid gap-1.5 text-sm text-[var(--ink-soft)]">
          Fecha
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-12 border border-[var(--ink)]/25 bg-white/70 px-3.5 text-lg text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
        </label>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm text-[var(--ink-soft)]">Color del sobre</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={`${id}-paper`}>
          <span id={`${id}-paper`} className="sr-only">
            Color del sobre
          </span>
          {PAPERS.map((s) => (
            <button
              key={s.hex}
              type="button"
              role="radio"
              aria-checked={paper === s.hex}
              onClick={() => setPaper(s.hex)}
              className={`lp-choice flex min-h-11 items-center gap-2 border px-3.5 text-base ${
                paper === s.hex
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                  : "border-[var(--ink)]/25 hover:border-[var(--ink)]"
              }`}
            >
              <span aria-hidden className="size-3.5 rounded-full ring-1 ring-black/10" style={{ background: s.hex }} />
              {s.name}
            </button>
          ))}
        </div>
      </fieldset>
    </form>
  );

  // ── Versión fija: sin WebGL o con movimiento reducido ──────────────────────
  if (mode === "static") {
    return (
      <section className="mx-auto grid max-w-[84rem] items-center gap-12 px-[clamp(1.25rem,3.8vw,4rem)] pb-24 pt-6 md:grid-cols-2 md:pt-12">
        <div>
          <h1 className="text-[clamp(2.6rem,5.2vw,5rem)] font-[520] leading-[1.02] text-balance">
            Tu invitación de boda, en un link que se abre como un sobre
          </h1>
          <p className="mt-5 max-w-[36ch] text-lg leading-relaxed text-[var(--ink-soft)]">
            Créala gratis, compártela por WhatsApp y recibe las confirmaciones en tu lista de invitados. Escribe sus nombres
            para ver cómo queda.
          </p>
          {form}
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href={demoHref} className="lp-button">
              Ver mi invitación
            </Link>
            <Link href={CREATE_HREF} className="lp-link">
              Crear mi invitación
            </Link>
          </div>
        </div>
        <figure>
          <div className="lp-envelope" style={{ "--envelope": paper, "--seal-color": "#b08a4e" } as React.CSSProperties}>
            <div className="lp-envelope__seal">
              <span className="lp-serif text-[clamp(0.9rem,2vw,1.4rem)] font-semibold text-white/85">{initials}</span>
            </div>
            <p className="lp-serif absolute inset-x-0 bottom-[9%] text-center text-[clamp(1rem,2.2vw,1.6rem)] text-[var(--ink)]/80">
              {shownNames} · {dateLabel}
            </p>
          </div>
          <figcaption className="mt-3 text-sm text-[var(--ink-soft)]">Vista previa con tus datos.</figcaption>
        </figure>
      </section>
    );
  }

  // ── Versión inmersiva: la apertura queda fija mientras el sobre se abre ──────
  // Columna de texto a la izquierda (arriba en el celular) y el sobre a la derecha (abajo).
  return (
    <section ref={section} className="relative h-[300svh] md:h-[340svh]" aria-label="Ejemplo interactivo">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="lp-stage absolute inset-x-0 bottom-0 top-[40%] md:inset-y-0 md:left-[40%] md:right-0 md:top-0">
          {/* Mismo sobre en versión fija, en el lugar donde aparecerá el 3D */}
          <div
            aria-hidden
            className={`lp-stage__placeholder ${sceneReady ? "is-hidden" : ""}`}
            style={{ "--envelope": paper, "--seal-color": "#b08a4e" } as React.CSSProperties}
          >
            <div className="lp-envelope">
              <div className="lp-envelope__seal">
                <span className="lp-serif text-[clamp(0.8rem,2.4vw,1.3rem)] font-semibold text-white/85">{initials}</span>
              </div>
            </div>
          </div>
          {mode === "3d" ? (
            <EnvelopeScene
              progress={progressRef}
              names={shownNames}
              date={dateLabel}
              initials={initials}
              paper={paper}
              fontFamily={cormorant.style.fontFamily}
              active={active}
              onReady={() => setSceneReady(true)}
            />
          ) : null}
        </div>

        <div className="relative z-10 mx-auto h-full max-w-[84rem] px-[clamp(1.25rem,3.8vw,4rem)]">
          <div className="relative pt-2 md:flex md:h-full md:max-w-[min(34rem,38vw)] md:flex-col md:justify-center md:pb-[8vh] md:pt-0">
            {/* Título y personalización */}
            <motion.div style={{ opacity: introOpacity, y: introY, pointerEvents: introEvents }}>
              <h1 className="text-[clamp(2.1rem,4.6vw,4.6rem)] font-[520] leading-[1.02] text-balance">
                Tu invitación de boda, en un link que se abre como un sobre
              </h1>
              <p className="mt-4 hidden max-w-[36ch] text-lg leading-relaxed text-[var(--ink-soft)] md:block">
                Créala gratis y compártela por WhatsApp. Escribe sus nombres y baja para abrirla.
              </p>
              <div className="hidden md:block">{form}</div>
              {/* En el celular, solo los nombres para no tapar el sobre */}
              <label className="mt-4 grid max-w-sm gap-1.5 text-sm text-[var(--ink-soft)] md:hidden">
                Escribe sus nombres
                <input
                  value={names}
                  onChange={(e) => setNames(e.target.value.slice(0, 40))}
                  className="min-h-12 border border-[var(--ink)]/25 bg-white/70 px-3.5 text-lg text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            </motion.div>

            {/* Frases del recorrido y cierre, en el mismo lugar que el título */}
            <div className="pointer-events-none absolute inset-x-0 top-2 md:top-1/2 md:-translate-y-1/2">
              <div className="relative">
                <Caption progress={scrollYProgress} range={[0.08, 0.13, 0.25, 0.3]}>
                  Primero, un sobre con su sello.
                </Caption>
                <Caption progress={scrollYProgress} range={[0.3, 0.35, 0.5, 0.55]}>
                  Al abrirlo, empieza su historia.
                </Caption>
                <Caption progress={scrollYProgress} range={[0.55, 0.6, 0.78, 0.83]}>
                  Con sus nombres y su fecha.
                </Caption>
                <motion.div style={{ opacity: endOpacity, y: endY, pointerEvents: endEvents }} className="absolute inset-x-0 top-0">
                  <p className="lp-serif text-[clamp(2.1rem,4.4vw,4rem)] leading-[1.05] text-balance">
                    Lista para compartir con un link.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-5">
                    <Link href={demoHref} className="lp-button">
                      Ver mi invitación completa
                    </Link>
                    <Link href={CREATE_HREF} className="lp-link">
                      Crear mi invitación
                    </Link>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>

        <motion.p
          style={{ opacity: introOpacity }}
          className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 text-sm text-[var(--ink-soft)] md:left-[70%]"
        >
          Baja para abrir el sobre
        </motion.p>
      </div>
    </section>
  );
}
