"use client";

import Link from "next/link";

type Props = {
  title: string;
  names: string;
  opensAt: string;
  closesAt: string;
  limit: number;
  timeZone: string;
  invitationHref: string;
};

/** Antes del horario: cuándo se abre y cómo funciona. */
export function WaitingScreen({ title, names, opensAt, closesAt, limit, timeZone, invitationHref }: Props) {
  const when = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-MX", { timeZone, ...opts }).format(new Date(iso));

  return (
    <main className="cam flex min-h-dvh flex-col items-center justify-center bg-[#0d0b0a] px-6 py-16 text-center text-[#f3ece2]">
      <p className="text-sm text-[#f3ece2]/60">{names}</p>
      <h1 className="cam-serif mt-2 text-[2.6rem] leading-[1.05]">{title}</h1>
      <p className="mt-6 max-w-[30ch] text-lg leading-relaxed">
        Se abre a las {when(opensAt, { hour: "numeric", minute: "2-digit" })} del{" "}
        {when(opensAt, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}.
      </p>

      <ul className="mt-10 max-w-sm space-y-3 text-left text-[0.95rem] leading-relaxed text-[#f3ece2]/75">
        <li>
          Tendrás <strong className="font-semibold text-[#f3ece2]">{limit} fotos</strong>, como un rollo de cámara desechable.
        </li>
        <li>
          No las verás al momento: se revelan a las {when(closesAt, { hour: "numeric", minute: "2-digit" })} del{" "}
          {when(closesAt, { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}.
        </li>
        <li>Todas las fotos se guardan para los anfitriones.</li>
      </ul>

      <Link href={invitationHref} className="cam-ghost mt-12">
        Volver a la invitación
      </Link>
    </main>
  );
}
