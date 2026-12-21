"use client";

import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  delay?: number;
  /** Distancia inicial en px. Pequeña a propósito: el contenido ya está casi en su lugar. */
  y?: number;
  className?: string;
};

/**
 * Entrada suave al hacer scroll. Solo opacidad y transform; con movimiento
 * reducido el contenido aparece directamente en su lugar.
 */
export function Reveal({ children, delay = 0, y = 16, className }: RevealProps) {
  const reduce = usePrefersReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={
        reduce
          ? { duration: 0.2 }
          : { duration: 0.6, delay, ease: [0.23, 1, 0.32, 1] }
      }
    >
      {children}
    </motion.div>
  );
}
