"use client";

import { useEffect, useRef, useState } from "react";
import { ENVELOPE_OPEN_EVENT } from "@/features/invitation/components/EnvelopeCover";

type Props = { src: string; title: string | null; hasEnvelope: boolean };

/**
 * Canción de la invitación. Empieza al abrir el sobre (ese toque la desbloquea en iPhone);
 * sin sobre, espera a que el invitado toque el botón. Siempre se puede pausar.
 */
export function InvitationMusic({ src, title, hasEnvelope }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!hasEnvelope) return;
    const start = () => {
      const el = audio.current;
      if (!el) return;
      el.volume = 0.7;
      el.play().catch(() => {});
    };
    window.addEventListener(ENVELOPE_OPEN_EVENT, start);
    return () => window.removeEventListener(ENVELOPE_OPEN_EVENT, start);
  }, [hasEnvelope]);

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const label = playing ? "Pausar música" : "Reproducir música";

  return (
    <>
      <audio
        ref={audio}
        src={src}
        loop
        preload={hasEnvelope ? "auto" : "none"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={title ? `${label}: ${title}` : label}
        aria-pressed={playing}
        title={title ?? undefined}
        className="inv-music"
      >
        {playing ? (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="currentColor">
            <rect x="6.5" y="5" width="3.6" height="14" rx="1" />
            <rect x="13.9" y="5" width="3.6" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="currentColor">
            <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" />
          </svg>
        )}
        {!playing && !hasEnvelope ? <span className="text-sm">Música</span> : null}
      </button>
    </>
  );
}
