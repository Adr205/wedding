"use client";

import Link from "next/link";
import { useState } from "react";

export type RollPhoto = { id: string; url: string; filteredUrl: string | null; takenAt: string };

type Props = {
  title: string;
  names: string;
  guestName: string;
  photos: RollPhoto[];
  pending: number;
  invitationHref: string;
};

/** Después del cierre: las fotos que tomó el invitado. */
export function RevealedRoll({ title, names, guestName, photos, pending, invitationHref }: Props) {
  const [open, setOpen] = useState<RollPhoto | null>(null);

  return (
    <main className="cam min-h-dvh bg-[#0d0b0a] px-4 pb-16 pt-12 text-[#f3ece2]">
      <header className="mx-auto max-w-3xl px-2 text-center">
        <p className="text-sm text-[#f3ece2]/60">{names}</p>
        <h1 className="cam-serif mt-2 text-[2.4rem] leading-[1.05]">Tu rollo</h1>
        <p className="mt-3 text-[#f3ece2]/75">
          {photos.length > 0
            ? photos.length === 1
              ? `${guestName}, esta es la foto que tomaste con la ${title.toLowerCase()}.`
              : `${guestName}, estas son las ${photos.length} fotos que tomaste con la ${title.toLowerCase()}.`
            : `${guestName}, no tomaste fotos con la ${title.toLowerCase()}.`}
        </p>
        {pending > 0 ? (
          <p className="mt-2 text-sm text-[#f3ece2]/60">
            Quedan {pending} {pending === 1 ? "foto" : "fotos"} por subir desde este teléfono. Deja esta página abierta con señal.
          </p>
        ) : null}
      </header>

      {photos.length > 0 ? (
        <ul className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-3">
          {photos.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setOpen(p)} className="block aspect-[3/4] w-full overflow-hidden rounded-lg bg-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal */}
                <img src={p.filteredUrl ?? p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-12 text-center">
        <Link href={invitationHref} className="cam-ghost">
          Volver a la invitación
        </Link>
      </div>

      {open ? (
        <div role="dialog" aria-modal className="fixed inset-0 z-10 flex flex-col bg-black/95" onClick={() => setOpen(null)}>
          <div className="flex justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]" onClick={(e) => e.stopPropagation()}>
            <a href={open.filteredUrl ?? open.url} target="_blank" rel="noreferrer" className="cam-ghost text-sm">
              Abrir para guardar
            </a>
            <button type="button" className="cam-ghost text-sm" onClick={() => setOpen(null)}>
              Cerrar
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal */}
          <img src={open.filteredUrl ?? open.url} alt="" className="min-h-0 flex-1 object-contain p-3" />
          <p className="pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-white/50">
            Mantén presionada la foto para guardarla en tu teléfono.
          </p>
        </div>
      ) : null}
    </main>
  );
}
