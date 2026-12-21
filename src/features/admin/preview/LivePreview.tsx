"use client";

import { useEffect, useState } from "react";
import { InvitationRenderer } from "@/features/invitation/components/InvitationRenderer";
import type { FullInvitation } from "@/features/invitation/types";

type PreviewMessage = { type: "avc-preview"; invitation: FullInvitation; replay: number };

/**
 * Página que vive dentro del iframe del editor. Recibe el borrador por postMessage
 * (solo del mismo origen) y lo dibuja con el mismo renderizador que ven los invitados.
 */
export function LivePreview() {
  const [message, setMessage] = useState<PreviewMessage | null>(null);

  useEffect(() => {
    // En la vista previa nada se envía: confirmaciones, mensajes y fotos responden con un aviso.
    const originalFetch = window.fetch;
    window.fetch = (input, init) => {
      const method = (init?.method ?? "GET").toUpperCase();
      if (method !== "GET" && method !== "HEAD") {
        return Promise.resolve(
          new Response(JSON.stringify({ message: "Es una vista previa: no se envió nada." }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      return originalFetch(input, init);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as PreviewMessage | undefined;
      if (data?.type === "avc-preview" && data.invitation) setMessage(data);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "avc-preview-ready" }, window.location.origin);

    return () => {
      window.removeEventListener("message", onMessage);
      window.fetch = originalFetch;
    };
  }, []);

  if (!message) {
    return <p className="p-8 text-center text-sm text-stone-500">Cargando la vista previa…</p>;
  }

  // Cambiar `replay` vuelve a montar la invitación, para ver el sobre cerrado otra vez.
  return <InvitationRenderer key={message.replay} invitation={message.invitation} />;
}
