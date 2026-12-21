"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Ancho de un iPhone: la invitación siempre se dibuja a este ancho y luego se escala. */
const DEVICE_WIDTH = 390;

type Props = {
  src: string;
  title: string;
  /** Para que el recorrido mueva el scroll de la invitación. */
  frameRef?: RefObject<HTMLIFrameElement | null>;
  /** false: el teléfono avanza con la página y no recibe toques. */
  interactive?: boolean;
  /** Cuando la invitación terminó de cargar. */
  onLoad?: () => void;
};

/**
 * Pantalla del teléfono de la landing.
 * - La invitación se dibuja a 390 px y se escala al tamaño del teléfono, así se lee igual
 *   en un celular angosto que en escritorio (antes se apretaba a ~190 px).
 * - Empieza a cargar antes de llegar a ella, y mientras tanto muestra la portada fija.
 */
export function PhoneScreen({ src, title, frameRef, interactive = true, onLoad }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const ownFrame = useRef<HTMLIFrameElement>(null);
  const frame = frameRef ?? ownFrame;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    // Carga con dos pantallas de anticipación, no al llegar.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "200% 0px" },
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const scale = size.w ? size.w / DEVICE_WIDTH : 1;

  return (
    <div ref={box} className="lp-phone__screen">
      {near && size.w ? (
        <iframe
          ref={frame}
          src={src}
          title={title}
          tabIndex={interactive ? undefined : -1}
          onLoad={() => {
            setLoaded(true);
            onLoad?.();
          }}
          style={{
            width: DEVICE_WIDTH,
            height: size.h / scale,
            transform: `scale(${scale})`,
            pointerEvents: interactive ? undefined : "none",
          }}
        />
      ) : null}

      {/* Portada fija con el mismo aspecto que la invitación, mientras carga */}
      <div className={`lp-phone__poster ${loaded ? "is-hidden" : ""}`} aria-hidden>
        <div style={{ transform: `scale(${scale})`, width: DEVICE_WIDTH }} className="origin-top-left">
          <div className="flex flex-col items-center px-6 pt-[120px] text-center">
            <p className="lp-serif text-[1.15rem] italic text-[#9a7640]">Nos casamos</p>
            <p className="lp-serif mt-4 text-[3.4rem] leading-[1.05]">
              Sofía &amp;
              <br />
              Alejandro
            </p>
            <div className="lp-serif mt-10 flex items-center gap-5 text-[1.3rem]">
              <span className="border-r border-[#9a7640]/50 py-3 pr-5">Junio</span>
              <span className="text-[2.6rem] leading-none">12</span>
              <span className="border-l border-[#9a7640]/50 py-3 pl-5">2027</span>
            </div>
            <p className="mt-4 text-sm text-[var(--ink-soft)]">17:00 hrs</p>
          </div>
        </div>
      </div>
    </div>
  );
}
