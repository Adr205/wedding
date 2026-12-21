"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { EventRow } from "@/features/invitation/types";
import {
  mergeEnvelope,
  resolveEnvelope,
  type EnvelopeConfig,
  type ResolvedEnvelope,
} from "@/features/invitation/types/envelope";

// El 3D se descarga aparte y solo en el navegador.
const EnvelopeScene = dynamic(() => import("@/features/envelope3d/EnvelopeScene"), { ssr: false, loading: () => null });

const OPEN_MS = 2600;
const HEADLINE: Record<string, string> = { wedding: "Nos casamos", xv: "Mis XV años" };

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

function initialsOf(names: string) {
  const parts = names.split(/\s*(?:&|\by\b)\s*/i).filter(Boolean).slice(0, 2);
  return parts.map((p) => p.trim().charAt(0).toUpperCase()).join(" & ");
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type GateProps = {
  config?: EnvelopeConfig | null;
  event: EventRow;
  fallbackFontKey: string;
  children: ReactNode;
};

/** Se dispara en el toque que abre el sobre (la música lo escucha). */
export const ENVELOPE_OPEN_EVENT = "avc:envelope-open";

export function EnvelopeGate({ config, event, fallbackFontKey, children }: GateProps) {
  const envelope = mergeEnvelope(config);
  const [opened, setOpened] = useState(!envelope.enabled);

  useEffect(() => {
    if (opened) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [opened]);

  if (!envelope.enabled) return <>{children}</>;

  const resolved = resolveEnvelope(envelope, event);
  const headline = resolved.headline || HEADLINE[event.event_type] || "Te invitamos";

  return (
    <>
      {children}
      <AnimatePresence>
        {!opened ? (
          <EnvelopeCover
            envelope={resolved}
            headline={headline}
            fontKey={resolved.fontKey || fallbackFontKey}
            onOpen={() => setOpened(true)}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}

type CoverProps = {
  envelope: ResolvedEnvelope;
  headline: string;
  fontKey: string;
  onOpen: () => void;
};

function EnvelopeCover({ envelope, headline, fontKey, onOpen }: CoverProps) {
  const fontFamily = `'${fontKey}', Georgia, serif`;
  const reduce = useReducedMotion();
  const hasWebGL = useSyncExternalStore(noopSubscribe, supportsWebGL, () => null);
  // El sobre con imagen de textura se queda en su versión plana.
  const use3d = hasWebGL === true && !reduce && envelope.envelopeFill !== "image";

  const [ready, setReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const progress = useRef(0);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const open = () => {
    if (opening) return;
    // Mismo toque que abre el sobre: aquí el navegador permite empezar la música.
    window.dispatchEvent(new Event(ENVELOPE_OPEN_EVENT));
    if (!use3d || !ready) {
      onOpen();
      return;
    }
    setOpening(true);
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / OPEN_MS);
      progress.current = easeInOut(t);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else onOpen();
    };
    frame.current = requestAnimationFrame(tick);
  };

  const initials = envelope.initials || initialsOf(envelope.displayName) || "♥";

  return (
    <motion.div
      className="fixed inset-0 z-[45] flex flex-col items-center justify-center overflow-hidden px-6 py-12"
      style={{ backgroundColor: envelope.backgroundColor, color: envelope.textColor }}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
    >
      <motion.div
        animate={{ opacity: opening ? 0 : 1, y: opening ? -12 : 0 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 text-center"
      >
        <p className="text-[1.15rem] italic opacity-70" style={{ fontFamily }}>
          {headline}
        </p>
        <h1 className="mt-2 text-[2.7rem] font-normal leading-[1.05] sm:text-6xl" style={{ fontFamily }}>
          {envelope.displayName}
        </h1>
        {envelope.dateLabel ? <p className="mt-3 text-base opacity-60">{envelope.dateLabel}</p> : null}
      </motion.div>

      <button
        type="button"
        onClick={open}
        aria-label="Abrir la invitación"
        className="group relative mt-6 h-[min(52svh,26rem)] w-full max-w-[34rem] cursor-pointer touch-manipulation rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-current/30"
      >
        {/* Sobre plano: respaldo y mientras carga el 3D */}
        <motion.div
          animate={{ opacity: use3d && ready ? 0 : 1 }}
          transition={{ duration: 0.3 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="relative w-[280px] transition-transform duration-300 group-hover:-translate-y-1 sm:w-[340px]">
            <PaperEnvelope
              color={envelope.envelopeColor}
              textureUrl={envelope.envelopeFill === "image" ? envelope.envelopeImageUrl : ""}
            />
            <WaxSeal
              color={envelope.sealColor}
              initials={initials}
              fontFamily={fontFamily}
              className="pointer-events-none absolute left-1/2 top-[51%] z-20 h-16 w-16 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_6px_rgba(0,0,0,0.22)] sm:h-[4.5rem] sm:w-[4.5rem]"
            />
          </div>
        </motion.div>

        {use3d ? (
          <div className="pointer-events-none absolute -inset-x-6 -inset-y-[30%]">
            <EnvelopeScene
              progress={progress}
              names={envelope.displayName}
              date={envelope.dateLabel}
              initials={initials}
              paper={envelope.envelopeColor}
              fontFamily={fontFamily}
              headline={headline}
              sealColor={envelope.sealColor}
              active
              onReady={() => setReady(true)}
            />
          </div>
        ) : null}
      </button>

      {envelope.hint ? (
        <motion.p
          animate={{ opacity: opening ? 0 : 0.6 }}
          className="relative z-10 mt-6 text-sm"
        >
          {envelope.hint}
        </motion.p>
      ) : null}
    </motion.div>
  );
}

function PaperEnvelope({ color, textureUrl }: { color: string; textureUrl?: string }) {
  const flap = shadeHex(color, 14);
  const body = shadeHex(color, -4);
  const crease = shadeHex(color, -22);
  const highlight = shadeHex(color, 26);
  const useTexture = Boolean(textureUrl);

  return (
    <div className="relative aspect-[360/230] w-full drop-shadow-[0_16px_28px_rgba(30,25,20,0.18)]">
      <div
        className="absolute inset-0 rounded-[5px]"
        style={
          useTexture
            ? {
                backgroundImage: `url(${textureUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : {
                background: `linear-gradient(180deg, ${body} 0%, ${shadeHex(color, -12)} 100%)`,
              }
        }
      />
      <div
        className="absolute inset-x-0 top-0 h-[53%]"
        style={{
          clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          WebkitClipPath: "polygon(0 0, 100% 0, 50% 100%)",
          ...(useTexture
            ? {
                backgroundImage: `url(${textureUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center top",
                filter: "brightness(1.06)",
                WebkitFilter: "brightness(1.06)",
              }
            : {
                background: `linear-gradient(160deg, ${highlight} 0%, ${flap} 55%, ${color} 100%)`,
              }),
        }}
      />
      <svg viewBox="0 0 360 230" className="absolute inset-0 h-full w-full" aria-hidden>
        <path
          d="M3 3 L180 122 L357 3"
          fill="none"
          stroke={useTexture ? "rgba(40,30,20,0.28)" : crease}
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

function shadeHex(hex: string, amount: number): string {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  const to = (start: number) =>
    clamp(parseInt(raw.slice(start, start + 2), 16) + amount)
      .toString(16)
      .padStart(2, "0");
  return `#${to(0)}${to(2)}${to(4)}`;
}

/** Sello de cera dibujado: toma el color del editor y las iniciales de los novios. */
function WaxSeal({
  color,
  initials,
  fontFamily,
  className,
}: {
  color: string;
  initials: string;
  fontFamily: string;
  className?: string;
}) {
  const id = `seal-${color.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-g`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.3" />
        </radialGradient>
      </defs>
      {/* Borde irregular de la cera */}
      <path
        d="M50 3c6 0 9 4 14 5s10-1 13 3 2 9 5 13 8 6 8 12-4 8-4 14 5 9 3 14-8 5-11 9-3 10-8 12-10-1-15 1-8 6-14 6-9-4-14-5-10 1-13-3-2-9-5-13-8-6-8-12 4-8 4-14-5-9-3-14 8-5 11-9 3-10 8-12 10 1 15-1 8-6 14-6z"
        fill={color}
      />
      <path
        d="M50 3c6 0 9 4 14 5s10-1 13 3 2 9 5 13 8 6 8 12-4 8-4 14 5 9 3 14-8 5-11 9-3 10-8 12-10-1-15 1-8 6-14 6-9-4-14-5-10 1-13-3-2-9-5-13-8-6-8-12 4-8 4-14-5-9-3-14 8-5 11-9 3-10 8-12 10 1 15-1 8-6 14-6z"
        fill={`url(#${id}-g)`}
      />
      <circle cx="50" cy="50" r="29" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="2" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={initials.length > 3 ? 15 : 20}
        style={{ fontFamily }}
        fill="#000"
        fillOpacity="0.45"
        stroke="#fff"
        strokeOpacity="0.18"
        strokeWidth="0.6"
      >
        {initials}
      </text>
    </svg>
  );
}
