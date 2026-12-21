"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Prefijo del QR de llegada: lo distingue de otros QR que alguien pudiera mostrar. */
export const CHECKIN_PREFIX = "AVC1:";

type Props = { code: string; name: string; people: number };

/** Pase de entrada: QR que se escanea en la recepción del evento. */
export function CheckinPass({ code, name, people }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(`${CHECKIN_PREFIX}${code}`, { margin: 1, width: 480, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <div className="mx-auto mt-8 max-w-[17rem] border border-[color-mix(in_srgb,var(--inv-accent)_45%,transparent)] px-6 py-6">
      <p className="inv-label">Pase de entrada</p>
      <div className="mx-auto mt-4 aspect-square w-full max-w-[12rem] bg-white p-2">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen generada en el navegador
          <img src={src} alt={`Código QR de entrada de ${name}`} className="h-full w-full" />
        ) : null}
      </div>
      <p className="mt-4 text-base">{name}</p>
      <p className="inv-soft text-sm">{people === 1 ? "1 persona" : `${people} personas`}</p>
      <p className="inv-soft mt-3 text-sm">Muéstralo al llegar. También puedes guardarlo en tus fotos.</p>
      {src ? (
        <a href={src} download="pase-de-entrada.png" className="inv-link mt-3 justify-center text-sm">
          Guardar imagen
        </a>
      ) : null}
    </div>
  );
}
