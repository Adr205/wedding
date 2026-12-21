"use client";

import Image from "next/image";
import { motion, useScroll } from "framer-motion";
import { useRange } from "./useRange";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { useRef, type ReactNode } from "react";

type ParallaxImageProps = {
  src: string;
  alt: string;
  /** Cuánto se desplaza la foto respecto al marco, en % de su alto. */
  depth?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  children?: ReactNode;
};

/**
 * Foto que se mueve más lento que la página dentro de su marco.
 * Solo transform; con movimiento reducido queda quieta.
 */
export function ParallaxImage({ src, alt, depth = 12, className, sizes = "100vw", priority, children }: ParallaxImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useRange(scrollYProgress, [0, 1], [`-${depth}%`, `${depth}%`]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className ?? ""}`}>
      <motion.div style={reduce ? undefined : { y }} className="absolute inset-x-0 -inset-y-[14%]">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </motion.div>
      {children}
    </div>
  );
}

/** Desplaza su contenido a otra velocidad que la página (para capas superpuestas). */
export function Drift({ children, distance = 60, className }: { children: ReactNode; distance?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useRange(scrollYProgress, [0, 1], [distance, -distance]);
  return (
    <motion.div ref={ref} style={reduce ? undefined : { y }} className={className}>
      {children}
    </motion.div>
  );
}
