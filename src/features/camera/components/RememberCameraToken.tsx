"use client";

import { useEffect } from "react";
import { cameraTokenKey } from "./TableEntry";

/** Guarda el token en el teléfono: si después escanea el QR de mesa, entra directo. */
export function RememberCameraToken({ slug, token }: { slug: string; token: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(cameraTokenKey(slug), token);
    } catch {
      // Almacenamiento bloqueado: no pasa nada, solo tendrá que escribir su nombre.
    }
  }, [slug, token]);
  return null;
}
