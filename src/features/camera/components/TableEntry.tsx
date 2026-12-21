"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Props = {
  slug: string;
  title: string;
  names: string;
  /** El link traía un token que no es de este evento. */
  invalidLink?: boolean;
};

export const cameraTokenKey = (slug: string) => `avc-camera-token:${slug.toLowerCase()}`;

/**
 * Entrada desde el QR de mesa: el invitado escribe su nombre y, si está en la
 * lista, entra a su cámara. El teléfono recuerda el token para la próxima vez.
 */
export function TableEntry({ slug, title, names, invalidLink }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "none" | "many" | "error">("idle");

  // Si este teléfono ya entró antes, va directo a la cámara.
  useEffect(() => {
    if (invalidLink) return;
    const saved = localStorage.getItem(cameraTokenKey(slug));
    if (saved) router.replace(`/i/${slug}/camara?t=${saved}`);
  }, [invalidLink, router, slug]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("loading");
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    const res = await fetch(`/api/public/camera/${encodeURIComponent(slug)}/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, website }),
    }).catch(() => null);
    const j = res ? await res.json().catch(() => null) : null;
    if (j?.ok && j.token) {
      localStorage.setItem(cameraTokenKey(slug), j.token);
      router.replace(`/i/${slug}/camara?t=${j.token}`);
      return;
    }
    setState(j?.reason === "many" ? "many" : j?.reason === "none" ? "none" : "error");
  };

  return (
    <main className="cam flex min-h-dvh flex-col items-center justify-center bg-[#0d0b0a] px-6 py-16 text-[#f3ece2]">
      <div className="w-full max-w-sm">
        <p className="text-center text-sm text-[#f3ece2]/60">{names}</p>
        <h1 className="cam-serif mt-2 text-center text-[2.6rem] leading-[1.05]">{title}</h1>
        <p className="mt-4 text-center leading-relaxed text-[#f3ece2]/75">
          {invalidLink ? "Este link no es válido. " : ""}Escribe tu nombre como aparece en tu invitación.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-3">
          <label className="grid gap-1.5 text-sm text-[#f3ece2]/70">
            Nombre y apellido
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (state !== "loading") setState("idle");
              }}
              required
              minLength={3}
              autoComplete="name"
              className="min-h-12 rounded-lg border border-white/20 bg-white/5 px-3.5 text-lg text-[#f3ece2] outline-none focus:border-white/60"
            />
          </label>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <button type="submit" className="cam-button w-full" disabled={state === "loading"}>
            {state === "loading" ? "Buscando…" : "Entrar a la cámara"}
          </button>
          <p role="status" className="min-h-[3em] text-sm leading-relaxed text-[#f3d9b8]">
            {state === "none" && "No encontramos ese nombre en la lista. Revisa que tenga nombre y apellido como en tu invitación."}
            {state === "many" && "Hay más de una persona con ese nombre. Abre la cámara desde el botón de tu invitación personal."}
            {state === "error" && "No pudimos buscar tu nombre. Revisa tu señal e inténtalo de nuevo."}
          </p>
        </form>
      </div>
    </main>
  );
}
