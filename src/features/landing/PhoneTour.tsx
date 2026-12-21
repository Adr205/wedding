"use client";

import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, type MotionValue } from "framer-motion";
import { useRange } from "./useRange";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { PhoneScreen } from "./PhoneScreen";
import { useRef } from "react";

// Cada paso del recorrido con el tramo del scroll en que se lee.
const STEPS = [
  {
    title: "La fecha, siempre a la vista",
    body: "Sus nombres, el día y una cuenta regresiva que se actualiza sola.",
    range: [0, 0.04, 0.2, 0.26],
  },
  {
    title: "Cada celebración, con su hora y su lugar",
    body: "Ceremonia, recepción e itinerario. Cada lugar con botón para abrirlo en Maps y guardarlo en el calendario.",
    range: [0.26, 0.32, 0.5, 0.56],
  },
  {
    title: "Lo que se preguntan, ya respondido",
    body: "Código de vestimenta con su paleta de colores, si pueden ir niños y cómo hacerles llegar un regalo.",
    range: [0.56, 0.62, 0.78, 0.84],
  },
  {
    title: "Y una respuesta en tu lista",
    body: "Tus invitados confirman desde la misma invitación y tú ves quién viene, con cuántos acompañantes y en qué mesa.",
    range: [0.84, 0.9, 0.99, 1],
  },
] as const;

const DEMO_OPEN = "/i/demo?open=1";

function Step({ progress, step, index }: { progress: MotionValue<number>; step: (typeof STEPS)[number]; index: number }) {
  const opacity = useRange(progress, [...step.range], index === 0 ? [1, 1, 1, 0] : [0, 1, 1, index === STEPS.length - 1 ? 1 : 0]);
  const y = useRange(progress, [...step.range], [24, 0, 0, -24]);
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-x-0 top-1/2 -translate-y-1/2">
      <h3 className="text-[clamp(1.6rem,3.6vw,3.2rem)] font-[520] leading-[1.06] text-balance">{step.title}</h3>
      <p className="mt-3 max-w-[38ch] text-base leading-relaxed text-[var(--ink-soft)] md:mt-4 md:text-lg">{step.body}</p>
    </motion.div>
  );
}

export function PhoneTour() {
  const reduce = usePrefersReducedMotion();
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  // La invitación dentro del teléfono avanza junto con la página.
  const sync = (v: number) => {
    const doc = frame.current?.contentDocument?.scrollingElement;
    if (!doc) return;
    doc.scrollTop = v * (doc.scrollHeight - doc.clientHeight);
  };
  useMotionValueEvent(scrollYProgress, "change", sync);

  const bar = useRange(scrollYProgress, [0, 1], ["0%", "100%"]);

  if (reduce) {
    return (
      <section className="mx-auto grid max-w-[84rem] gap-12 px-[clamp(1.25rem,3.8vw,4rem)] py-24 md:grid-cols-2 md:items-center">
        <div className="space-y-8">
          <h2 className="text-[clamp(2rem,4.2vw,3.5rem)] font-[520] leading-[1.05]">Todo en una sola invitación</h2>
          {STEPS.map((s) => (
            <div key={s.title}>
              <h3 className="text-xl font-[600]">{s.title}</h3>
              <p className="mt-1 text-lg text-[var(--ink-soft)]">{s.body}</p>
            </div>
          ))}
        </div>
        <div className="lp-phone">
          <PhoneScreen src={DEMO_OPEN} title="Invitación de ejemplo" />
        </div>
      </section>
    );
  }

  return (
    <section ref={section} className="relative h-[320svh]" aria-label="Recorrido por la invitación">
      <div className="sticky top-0 grid h-svh grid-rows-[auto_1fr] items-center gap-6 px-[clamp(1.25rem,3.8vw,4rem)] py-[6vh] md:mx-auto md:max-w-[84rem] md:grid-cols-[1fr_minmax(0,330px)] md:grid-rows-1 md:gap-[clamp(3rem,8vw,9rem)]">
        <div className="relative h-[26svh] md:h-[60svh]">
          {STEPS.map((step, i) => (
            <Step key={step.title} progress={scrollYProgress} step={step} index={i} />
          ))}
        </div>

        <div className="relative">
          <div className="lp-phone lp-phone--tour">
            <PhoneScreen
              src={DEMO_OPEN}
              title="Invitación de ejemplo, avanza con la página"
              frameRef={frame}
              interactive={false}
              onLoad={() => sync(scrollYProgress.get())}
            />
          </div>
          <div className="mx-auto mt-4 h-0.5 w-[min(100%,200px)] overflow-hidden bg-[var(--ink)]/10" aria-hidden>
            <motion.div style={{ width: bar }} className="h-full bg-[var(--ink)]" />
          </div>
          <p className="mt-3 text-center text-sm text-[var(--ink-soft)]">
            Ejemplo.{" "}
            <Link href={DEMO_OPEN} className="lp-link">
              Ábrelo y recórrelo tú
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
