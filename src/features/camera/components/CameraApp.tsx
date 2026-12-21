"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { captureFromFile, captureFromVideo, playShutter, type Captured } from "../client/capture";
import { listPending, removePending, savePending, uploadShot } from "../client/queue";
import type { CameraState } from "../schedule";
import { RevealedRoll, type RollPhoto } from "./RevealedRoll";
import { WaitingScreen } from "./WaitingScreen";

export type CameraStatus = {
  state: CameraState;
  opensAt: string;
  closesAt: string;
  guestName: string;
  limit: number;
  used: number;
  photos: RollPhoto[];
};

type Props = {
  slug: string;
  token: string;
  title: string;
  names: string;
  timeZone: string;
  invitationHref: string;
  initial: CameraStatus;
};

const newId = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16),
      );

export function CameraApp({ slug, token, title, names, timeZone, invitationHref, initial }: Props) {
  const [status, setStatus] = useState(initial);
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(false);
  const pumping = useRef(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backoff = useRef(2000);
  // Para reintentar desde un temporizador sin que pump se llame a sí misma.
  const retry = useRef<() => void>(() => {});

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/public/camera/${encodeURIComponent(slug)}?t=${token}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const j = await res.json();
    setStatus({ state: j.state, opensAt: j.opensAt, closesAt: j.closesAt, guestName: j.guestName, limit: j.limit, used: j.used, photos: j.photos });
  }, [slug, token]);

  // Sube lo que haya en la cola, una foto a la vez. Si falla la red, reintenta más tarde.
  const pump = useCallback(async () => {
    if (pumping.current) return;
    pumping.current = true;
    if (retryTimer.current) clearTimeout(retryTimer.current);
    try {
      let queue = await listPending(token);
      setPending(queue.length);
      while (queue.length > 0) {
        const shot = queue[0];
        const result = await uploadShot(shot);
        if (result.kind === "retry") {
          setOffline(true);
          retryTimer.current = setTimeout(() => retry.current(), backoff.current);
          backoff.current = Math.min(backoff.current * 2, 30_000);
          return;
        }
        setOffline(false);
        backoff.current = 2000;
        await removePending(shot.clientId);
        if (result.kind === "done") {
          setStatus((s) => ({ ...s, used: Math.max(s.used, result.used), limit: result.limit }));
        } else if (result.code === "full" && result.limit) {
          setStatus((s) => ({ ...s, used: result.limit ?? s.used }));
        }
        queue = await listPending(token);
        setPending(queue.length);
      }
    } catch {
      // IndexedDB no disponible (modo privado muy restringido): no hay cola que subir.
    } finally {
      pumping.current = false;
    }
  }, [token]);

  useEffect(() => {
    retry.current = () => void pump();
  }, [pump]);

  useEffect(() => {
    // Al abrir, sube lo que haya quedado pendiente de una visita anterior.
    const first = setTimeout(() => void pump(), 0);
    const wake = () => {
      backoff.current = 2000;
      void pump();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        wake();
        void refresh();
      }
    };
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", onVisible);
      clearTimeout(first);
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [pump, refresh]);

  // Cambia de pantalla sola cuando abre o cuando se revela el rollo.
  useEffect(() => {
    const target = status.state === "before" ? status.opensAt : status.state === "open" ? status.closesAt : null;
    if (!target) return;
    const ms = new Date(target).getTime() - Date.now();
    const id = setTimeout(() => void refresh(), Math.max(1000, Math.min(ms + 1000, 2 ** 31 - 1)));
    return () => clearTimeout(id);
  }, [status.state, status.opensAt, status.closesAt, refresh]);

  const store = useCallback(
    async (shot: Captured) => {
      try {
        await savePending({ clientId: newId(), slug, token, takenAt: Date.now(), ...shot });
      } catch {
        // Sin IndexedDB, la foto se sube directo sin guardarse antes.
        const result = await uploadShot({ clientId: newId(), slug, token, takenAt: Date.now(), ...shot });
        if (result.kind === "done") setStatus((s) => ({ ...s, used: Math.max(s.used, result.used) }));
        return;
      }
      setPending((n) => n + 1);
      void pump();
    },
    [pump, slug, token],
  );

  if (status.state === "before") {
    return <WaitingScreen title={title} names={names} opensAt={status.opensAt} closesAt={status.closesAt} limit={status.limit} timeZone={timeZone} invitationHref={invitationHref} />;
  }
  if (status.state === "revealed" || status.state === "disabled") {
    return <RevealedRoll title={title} names={names} guestName={status.guestName} photos={status.photos} pending={pending} invitationHref={invitationHref} />;
  }

  const remaining = Math.max(0, status.limit - status.used - pending);
  return (
    <Viewfinder
      title={title}
      guestName={status.guestName}
      remaining={remaining}
      limit={status.limit}
      pending={pending}
      offline={offline}
      revealAt={status.closesAt}
      timeZone={timeZone}
      invitationHref={invitationHref}
      onCapture={store}
    />
  );
}

// ── Visor ────────────────────────────────────────────────────────────────────

type Facing = "environment" | "user";
type CamError = "denied" | "unsupported" | "failed" | null;

const FILM_KEY = "avc-camera-film";
const noopSubscribe = () => () => {};
const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

function Viewfinder({
  title,
  guestName,
  remaining,
  limit,
  pending,
  offline,
  revealAt,
  timeZone,
  invitationHref,
  onCapture,
}: {
  title: string;
  guestName: string;
  remaining: number;
  limit: number;
  pending: number;
  offline: boolean;
  revealAt: string;
  timeZone: string;
  invitationHref: string;
  onCapture: (shot: Captured) => Promise<void>;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<Facing>("environment");
  const [error, setError] = useState<CamError>(null);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Preferencia guardada del filtro; durante la hidratación vale false, como en el servidor.
  const savedFilm = useSyncExternalStore(noopSubscribe, () => localStorage.getItem(FILM_KEY) === "1", () => false);
  const [filmChoice, setFilmChoice] = useState<boolean | null>(null);
  const film = filmChoice ?? savedFilm;
  const [flash, setFlash] = useState<"none" | "light" | "shot">("none");
  const [busy, setBusy] = useState(false);
  const [bump, setBump] = useState(0);

  // Abre la cámara (y la vuelve a abrir al regresar a la pestaña: iOS la apaga en segundo plano).
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    let wakeLock: { release: () => Promise<void> } | null = null;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("unsupported");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1920 } },
        });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        const el = video.current;
        if (!el) return;
        el.srcObject = stream;
        await el.play().catch(() => {});
        setError(null);
        setReady(true);
        const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
        wakeLock = (await nav.wakeLock?.request("screen").catch(() => null)) ?? null;
      } catch (e) {
        const name = (e as DOMException)?.name;
        setError(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "failed");
      }
    }

    const stop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      void wakeLock?.release().catch(() => {});
      wakeLock = null;
      setReady(false);
    };
    const onVisible = () => {
      if (document.visibilityState === "hidden") stop();
      else if (!stream) void start();
    };

    void start();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      stop();
    };
  }, [facing, attempt]);

  const toggleFilm = () => {
    localStorage.setItem(FILM_KEY, film ? "0" : "1");
    setFilmChoice(!film);
  };

  const shoot = async () => {
    const el = video.current;
    if (!el || busy || remaining <= 0 || !ready) return;
    setBusy(true);
    playShutter();
    navigator.vibrate?.(12);
    try {
      if (facing === "user") {
        // Pantalla blanca como flash para las selfies.
        setFlash("light");
        await new Promise((r) => setTimeout(r, 180));
      }
      const shot = await captureFromVideo(el, { mirror: facing === "user", film });
      setFlash("shot");
      setBump((n) => n + 1);
      await onCapture(shot);
    } finally {
      setTimeout(() => setFlash("none"), 240);
      setBusy(false);
    }
  };

  const fromFile = async (file: File | undefined) => {
    if (!file || remaining <= 0) return;
    setBusy(true);
    try {
      const shot = await captureFromFile(file, { film });
      setBump((n) => n + 1);
      await onCapture(shot);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const at = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { timeZone, ...opts }).format(new Date(revealAt));
  const reveal = `a las ${at({ hour: "numeric", minute: "2-digit" })} del ${at({ weekday: "long", day: "numeric", month: "long" }).replace(",", "")}`;
  const empty = remaining <= 0;

  return (
    <div className="cam fixed inset-0 flex flex-col bg-[#0d0b0a] text-[#f3ece2]">
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        capture={facing}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void fromFile(e.target.files?.[0])}
      />

      {/* Barra superior */}
      <header className="flex items-start justify-between gap-4 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="cam-serif truncate text-xl leading-tight">{title}</p>
          <p className="truncate text-xs text-[#f3ece2]/60">{guestName}</p>
        </div>
        <Link href={invitationHref} className="cam-icon" aria-label="Volver a la invitación">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
      </header>

      {/* Visor */}
      <div className="relative mx-3 flex-1 overflow-hidden rounded-[22px] bg-black">
        <video
          ref={video}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 h-full w-full object-contain"
          style={{
            transform: facing === "user" ? "scaleX(-1)" : undefined,
            filter: film ? "sepia(0.28) saturate(1.12) contrast(1.06) brightness(1.03)" : undefined,
          }}
        />
        {film && ready ? (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute inset-0 opacity-[0.16] mix-blend-overlay" style={{ backgroundImage: NOISE }} />
            <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(40,24,14,0.5) 100%)" }} />
          </div>
        ) : null}

        {!ready && !error ? <p className="absolute inset-0 grid place-items-center text-sm text-[#f3ece2]/60">Abriendo la cámara…</p> : null}

        {error ? (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div className="max-w-xs space-y-4">
              <p className="cam-serif text-2xl leading-tight">
                {error === "denied" ? "Falta el permiso de la cámara" : "No pudimos abrir la cámara aquí"}
              </p>
              <p className="text-sm leading-relaxed text-[#f3ece2]/70">
                {error === "denied"
                  ? "En Safari toca aA en la barra de direcciones › Ajustes del sitio web › Cámara › Permitir. Después vuelve a intentarlo."
                  : "Algunas apps abren los links en su propio navegador. Abre este link en Safari o Chrome, o usa la cámara de tu teléfono."}
              </p>
              <div className="flex flex-col gap-2">
                <button type="button" className="cam-button" onClick={() => fileInput.current?.click()} disabled={empty}>
                  Usar la cámara del teléfono
                </button>
                <button type="button" className="cam-ghost" onClick={() => setAttempt((n) => n + 1)}>
                  Intentar de nuevo
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {empty ? (
          <div className="absolute inset-0 grid place-items-center bg-black/70 p-6 text-center backdrop-blur-sm">
            <div className="max-w-xs space-y-3">
              <p className="cam-serif text-3xl leading-tight">Ya usaste tus {limit} fotos</p>
              <p className="text-sm leading-relaxed text-[#f3ece2]/75">
                {pending > 0 ? "Estamos guardando las últimas. " : "Todas quedaron guardadas. "}
                Podrás verlas {reveal}.
              </p>
            </div>
          </div>
        ) : null}

        {/* Destello al tomar la foto */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-white transition-opacity"
          style={{ opacity: flash === "light" ? 1 : flash === "shot" ? 0.55 : 0, transitionDuration: flash === "none" ? "260ms" : "0ms" }}
        />
      </div>

      {/* Contador y controles */}
      <div className="px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mb-4 flex items-end justify-between text-xs text-[#f3ece2]/65">
          <p aria-live="polite">
            <span key={bump} className="cam-count cam-serif mr-1.5 inline-block text-4xl leading-none text-[#f3ece2]">
              {remaining}
            </span>
            {remaining === 1 ? "foto restante" : "fotos restantes"}
          </p>
          <p className="text-right">
            {pending > 0 ? (offline ? `Sin señal · ${pending} por subir` : `Guardando ${pending}…`) : status(limit, remaining)}
          </p>
        </div>

        <div className="grid grid-cols-3 items-center">
          <button
            type="button"
            onClick={toggleFilm}
            aria-pressed={film}
            className={`cam-chip justify-self-start ${film ? "is-on" : ""}`}
          >
            Película
          </button>
          <button
            type="button"
            onClick={() => void shoot()}
            disabled={busy || empty || !ready}
            className="cam-shutter justify-self-center"
            aria-label="Tomar foto"
          />
          <button
            type="button"
            onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
            className="cam-icon justify-self-end"
            aria-label={facing === "user" ? "Usar cámara trasera" : "Usar cámara frontal"}
            disabled={!!error}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9.5A2.5 2.5 0 0 1 6.5 7h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" />
              <path d="M9.2 12.2a3 3 0 0 1 5.3-1.4M14.8 14a3 3 0 0 1-5.3 1.4M14.5 9.6v1.4h-1.4M9.5 16.4V15h1.4" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

function status(limit: number, remaining: number) {
  if (remaining === limit) return "Se revelan al día siguiente";
  return "Todo guardado";
}
