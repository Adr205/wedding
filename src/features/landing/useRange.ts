"use client";

import { transform, useTransform, type MotionValue } from "framer-motion";

/**
 * Como useTransform(valor, entrada, salida), pero con función: así framer-motion no lo
 * delega a una animación del navegador ligada al scroll, que ignora los tramos intermedios.
 */
export function useRange<T extends number | string>(value: MotionValue<number>, input: number[], output: T[]) {
  return useTransform(value, (v) => transform(v, input, output) as T);
}
