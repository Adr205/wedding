"use client";

import { useEffect, useRef, useState } from "react";
import type { FullInvitation } from "@/features/invitation/types";

type Props = {
  invitation: FullInvitation;
  /** Al cambiar, la invitación se vuelve a montar (para ver el sobre cerrado otra vez). */
  replay: number;
};

/** Teléfono con la invitación en vivo. Le manda el borrador al iframe cada vez que cambia. */
export function PhonePreview({ invitation, replay }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Sube cada vez que el iframe avisa que está listo (también si se recarga).
  const [readyTick, setReadyTick] = useState(0);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if ((event.data as { type?: string })?.type === "avc-preview-ready") setReadyTick((n) => n + 1);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (readyTick === 0) return;
    const send = () =>
      frame.current?.contentWindow?.postMessage({ type: "avc-preview", invitation, replay }, window.location.origin);
    const timer = setTimeout(send, 120);
    return () => clearTimeout(timer);
  }, [invitation, replay, readyTick]);

  return (
    <div className="adm-phone">
      <iframe ref={frame} src="/preview/live" title="Vista previa de la invitación" />
    </div>
  );
}
