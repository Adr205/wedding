"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import "../camera.css";

type Launch = { state: "open" | "revealed"; remaining: number; title: string };

/**
 * Botón flotante en la invitación personal (?g=): lleva a la cámara mientras
 * está abierta y a "Tu rollo" cuando ya se reveló. No aparece en otro caso.
 */
export function CameraLauncher({ slug }: { slug: string }) {
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [token, setToken] = useState("");

  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("g");
    if (!g) return;
    let cancelled = false;
    fetch(`/api/public/camera/${encodeURIComponent(slug)}?t=${encodeURIComponent(g)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled || !j?.ok || (j.state !== "open" && j.state !== "revealed")) return;
        setToken(g);
        setLaunch({ state: j.state, remaining: Math.max(0, j.limit - j.used), title: j.title });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!launch) return null;

  return (
    <Link href={`/i/${slug}/camara?g=${token}`} className="cam-launch">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M4 9.5A2.5 2.5 0 0 1 6.5 7h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" />
        <circle cx="12" cy="13" r="3.2" />
      </svg>
      {launch.state === "revealed" ? "Ver mis fotos" : launch.title}
      {launch.state === "open" ? (
        <span className="text-[#f3ece2]/60">· {launch.remaining > 0 ? launch.remaining : "rollo completo"}</span>
      ) : null}
    </Link>
  );
}
