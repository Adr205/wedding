"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import jsQR from "jsqr";
import { receptionStats, type PublicReceptionGuest } from "@/features/guests/reception";

type Props = {
  /** Ruta de la API: la del panel o la del link de recepción. */
  endpoint: string;
  initialGuests: PublicReceptionGuest[];
  timeZone?: string;
};

type Result =
  | { kind: "ok"; guest: PublicReceptionGuest }
  | { kind: "already"; guest: PublicReceptionGuest }
  | { kind: "error"; message: string };

const normalize = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export function ReceptionDesk({ endpoint, initialGuests, timeZone = "America/Mexico_City" }: Props) {
  const [guests, setGuests] = useState(initialGuests);
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handling = useRef(false);

  const stats = receptionStats(guests);
  const time = (iso: string) => new Intl.DateTimeFormat("es-MX", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { guests?: PublicReceptionGuest[] };
      if (data.guests) setGuests(data.guests);
    } catch {
      // Sin señal: se intenta en la siguiente vuelta.
    }
  }, [endpoint]);

  // Varias personas pueden recibir a la vez: la lista se pone al día cada 10 s.
  useEffect(() => {
    const id = window.setInterval(() => void refresh(), 10_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const send = useCallback(
    async (body: object) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        already?: boolean;
        guest?: PublicReceptionGuest;
        guests?: PublicReceptionGuest[];
        message?: string;
      };
      if (data.guests) setGuests(data.guests);
      return { res, data };
    },
    [endpoint],
  );

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const onCode = useCallback(
    async (code: string) => {
      if (handling.current) return;
      handling.current = true;
      if (navigator.vibrate) navigator.vibrate(60);
      try {
        const { res, data } = await send({ code });
        if (res.ok && data.guest) setResult({ kind: data.already ? "already" : "ok", guest: data.guest });
        else setResult({ kind: "error", message: data.message ?? "No se pudo leer este QR" });
      } catch {
        setResult({ kind: "error", message: "Sin conexión. Intenta de nuevo o búscalo en la lista." });
      }
    },
    [send],
  );

  // Lee cuadros del video y busca un QR (jsQR funciona también en Safari de iPhone).
  useEffect(() => {
    if (!scanning || result) return;
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!ctx || video.readyState < 2 || now - last < 150) return;
      last = now;
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const found = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, {
        inversionAttempts: "dontInvert",
      });
      if (found?.data) void onCode(found.data);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scanning, result, onCode]);

  async function startCamera() {
    setCameraError(null);
    setResult(null);
    handling.current = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Este navegador no puede usar la cámara. Busca a los invitados en la lista.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        void video.play().catch(() => {});
      });
    } catch (err) {
      const denied = err instanceof DOMException && err.name === "NotAllowedError";
      setCameraError(
        denied
          ? "Falta el permiso de la cámara. Permítelo en los ajustes del navegador o busca a los invitados en la lista."
          : "No se pudo abrir la cámara. Busca a los invitados en la lista.",
      );
    }
  }

  function nextScan() {
    setResult(null);
    handling.current = false;
  }

  async function mark(g: PublicReceptionGuest, arrived: number) {
    setBusyId(g.id);
    try {
      const { res, data } = await send({ guestId: g.id, arrived });
      if (!res.ok) setResult({ kind: "error", message: data.message ?? "No se pudo registrar" });
    } catch {
      setResult({ kind: "error", message: "Sin conexión. Intenta de nuevo." });
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = normalize(query);
    const list = q
      ? guests.filter((g) => normalize(g.name).includes(q) || g.people.some((p) => normalize(p).includes(q)) || normalize(g.table ?? "").includes(q))
      : guests;
    // Primero quienes faltan por llegar; los que no asistirán, al final.
    const rank = (g: PublicReceptionGuest) => (g.status === "declined" ? 2 : g.arrived > 0 ? 1 : 0);
    return [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "es"));
  }, [guests, query]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="adm-panel p-4">
          <p className="adm-help text-xs">Personas que llegaron</p>
          <p className="adm-serif mt-1 text-4xl tabular-nums">
            {stats.arrived}
            <span className="adm-help text-lg"> de {stats.expected}</span>
          </p>
        </div>
        <div className="adm-panel p-4">
          <p className="adm-help text-xs">Invitaciones registradas</p>
          <p className="adm-serif mt-1 text-4xl tabular-nums">{stats.invitations}</p>
        </div>
      </div>

      <section className="adm-panel space-y-3 p-4">
        {scanning ? (
          <>
            <div className="relative overflow-hidden rounded-xl bg-black">
              <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" />
              {!result ? (
                <div aria-hidden className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-white/80" />
              ) : null}
            </div>
            {result ? <ResultCard result={result} time={time} onNext={nextScan} /> : <p className="adm-help text-sm">Apunta al QR del invitado.</p>}
            <button type="button" onClick={stopCamera} className="adm-ghost w-full text-sm">
              Cerrar cámara
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => void startCamera()} className="adm-button w-full py-3 text-base">
              Escanear QR
            </button>
            {cameraError ? <p role="alert" className="text-sm text-[#b3261e]">{cameraError}</p> : null}
            {result ? <ResultCard result={result} time={time} onNext={() => setResult(null)} /> : null}
          </>
        )}
      </section>

      <section className="space-y-3">
        <label htmlFor="reception-search" className="adm-help text-sm">
          ¿No trae su QR? Búscalo por nombre o mesa
        </label>
        <input
          id="reception-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nombre del invitado"
          className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base"
        />
        <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-white/60">
          {filtered.slice(0, 80).map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{g.name}</p>
                <p className="adm-help text-xs">
                  {g.status === "confirmed"
                    ? `${g.expected} ${g.expected === 1 ? "persona" : "personas"}`
                    : g.status === "declined"
                      ? "Dijo que no asistiría"
                      : "No confirmó"}
                  {g.table ? ` · ${g.table}` : ""}
                  {g.people.length > 1 ? ` · ${g.people.slice(1).join(", ")}` : ""}
                </p>
              </div>
              {g.arrived > 0 ? (
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
                    Llegaron {g.arrived}
                    {g.checkedInAt ? ` · ${time(g.checkedInAt)}` : ""}
                  </span>
                  <button
                    type="button"
                    className="adm-icon"
                    aria-label={`Una persona más de ${g.name}`}
                    disabled={busyId === g.id || g.arrived >= 21}
                    onClick={() => void mark(g, g.arrived + 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="adm-icon"
                    aria-label={`Una persona menos de ${g.name}`}
                    disabled={busyId === g.id}
                    onClick={() => void mark(g, g.arrived - 1)}
                  >
                    −
                  </button>
                </div>
              ) : (
                <button type="button" disabled={busyId === g.id} onClick={() => void mark(g, g.expected)} className="adm-ghost text-sm">
                  Marcar llegada
                </button>
              )}
            </li>
          ))}
          {filtered.length === 0 ? <li className="adm-help px-4 py-3 text-sm">No encontramos a nadie con ese nombre.</li> : null}
        </ul>
      </section>
    </div>
  );
}

function ResultCard({ result, time, onNext }: { result: Result; time: (iso: string) => string; onNext: () => void }) {
  if (result.kind === "error") {
    return (
      <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4">
        <p className="font-medium text-rose-900">{result.message}</p>
        <button type="button" onClick={onNext} className="adm-ghost mt-3 text-sm">
          Intentar otra vez
        </button>
      </div>
    );
  }
  const g = result.guest;
  const ok = result.kind === "ok";
  return (
    <div role="status" className={`rounded-xl border p-4 ${ok ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
      <p className={`text-xs font-medium ${ok ? "text-emerald-800" : "text-amber-800"}`}>
        {ok ? "Bienvenida registrada" : `Ya había llegado${g.checkedInAt ? ` a las ${time(g.checkedInAt)}` : ""}`}
      </p>
      <p className="adm-serif mt-1 text-3xl leading-tight">{g.name}</p>
      <p className="mt-1 text-sm">
        {g.arrived} {g.arrived === 1 ? "persona" : "personas"}
        {g.table ? ` · Mesa: ${g.table}` : ""}
      </p>
      {g.people.length > 1 ? <p className="adm-help mt-1 text-sm">Con {g.people.slice(1).join(", ")}</p> : null}
      {g.status !== "confirmed" ? <p className="mt-2 text-sm text-amber-800">No había confirmado su asistencia.</p> : null}
      <button type="button" onClick={onNext} className="adm-button mt-3 w-full text-sm">
        Escanear el siguiente
      </button>
    </div>
  );
}
