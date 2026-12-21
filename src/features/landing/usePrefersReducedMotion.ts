"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * "Reducir movimiento" del sistema (en iPhone: Ajustes › Accesibilidad › Movimiento).
 * A diferencia de useReducedMotion de framer-motion, durante la hidratación devuelve lo
 * mismo que el servidor (false) y cambia justo después: así no hay error de hidratación
 * en los teléfonos que tienen la opción activada.
 */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
