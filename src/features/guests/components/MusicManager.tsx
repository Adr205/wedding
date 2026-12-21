"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

type Props = { eventId: string; initialUrl: string | null; initialTitle: string | null };

const ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,.mp3,.m4a,.aac";
const MAX_MB = 15;

/** Canción de la invitación. Vive dentro del formulario del evento pero se guarda por su cuenta. */
export function MusicManager({ eventId, initialUrl, initialTitle }: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState(initialTitle ?? "");
  const [status, setStatus] = useState<"idle" | "uploading" | "saving" | "removing">("idle");
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = status !== "idle";

  async function save(path: string, songTitle: string) {
    const res = await fetch(`/api/admin/events/${eventId}/music`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save", path, title: songTitle }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message ?? "No se pudo guardar la canción");
    setUrl(data.music_url);
    return data;
  }

  async function upload(file: File) {
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`La canción pesa más de ${MAX_MB} MB. Usa un MP3 más ligero.`);
      return;
    }
    // Algunos navegadores no dicen el tipo de un .m4a; se deduce por la extensión.
    const type = file.type || (file.name.toLowerCase().endsWith(".m4a") ? "audio/mp4" : "audio/mpeg");
    setStatus("uploading");
    try {
      const res = await fetch(`/api/admin/events/${eventId}/music`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign", type, size: file.size }),
      });
      const signed = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(signed.message ?? "No se pudo preparar la subida");

      const { error } = await createClient()
        .storage.from("event-audio")
        .uploadToSignedUrl(signed.path, signed.token, file, { contentType: type });
      if (error) throw new Error("No se pudo subir la canción. Revisa tu conexión e intenta de nuevo.");

      const songTitle = title.trim() || file.name.replace(/\.[^.]+$/, "").slice(0, 120);
      setTitle(songTitle);
      setStatus("saving");
      await save(signed.path, songTitle);
      toast.success("Canción guardada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo subir la canción");
    } finally {
      setStatus("idle");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveTitle() {
    if (!url || title.trim() === (initialTitle ?? "")) return;
    const marker = "/event-audio/";
    const path = decodeURIComponent(url.slice(url.indexOf(marker) + marker.length));
    setStatus("saving");
    try {
      await save(path, title.trim());
      toast.success("Nombre guardado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar");
    } finally {
      setStatus("idle");
    }
  }

  async function remove() {
    if (!confirm("¿Quitar la canción de la invitación?")) return;
    setStatus("removing");
    try {
      const res = await fetch(`/api/admin/events/${eventId}/music`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setUrl(null);
      setTitle("");
      toast.success("Canción quitada");
    } catch {
      toast.error("No se pudo quitar la canción");
    } finally {
      setStatus("idle");
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
      <div>
        <h3 className="text-sm font-semibold">Música</h3>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Suena al abrir el sobre y se repite. Los invitados pueden pausarla. Sube un MP3 o M4A de hasta {MAX_MB} MB que
          tengas permiso de usar.
        </p>
      </div>

      {url ? (
        <div className="space-y-2">
          <audio src={url} controls preload="none" className="w-full" />
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex min-w-[12rem] flex-1 flex-col gap-1">
              <label htmlFor="music-title" className="text-xs text-zinc-500">
                Nombre de la canción (lo ven los invitados)
              </label>
              <input
                id="music-title"
                value={title}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => void saveTitle()}
                onKeyDown={(e) => {
                  // Enter no debe enviar el formulario del evento.
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
              />
            </div>
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="adm-ghost text-sm">
              Cambiar canción
            </button>
            <button type="button" disabled={busy} onClick={() => void remove()} className="adm-ghost text-sm">
              Quitar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="adm-ghost text-sm">
          Subir canción
        </button>
      )}

      {busy ? (
        <p className="text-xs text-zinc-500" aria-live="polite">
          {status === "uploading" ? "Subiendo canción…" : status === "saving" ? "Guardando…" : "Quitando…"}
        </p>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
    </div>
  );
}
