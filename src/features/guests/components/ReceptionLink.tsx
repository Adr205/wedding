"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import type { GuestSettings } from "@/features/guests/server";

type Props = { eventId: string; origin: string; initial: GuestSettings; isPublished: boolean };

/** Link secreto para quien recibe en la puerta: se activa, se comparte y se puede cambiar. */
export function ReceptionLink({ eventId, origin, initial, isPublished }: Props) {
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const link = `${origin}/recepcion/${settings.reception_token}`;

  useEffect(() => {
    let cancelled = false;
    if (!settings.reception_enabled) return;
    QRCode.toDataURL(link, { margin: 1, width: 360 })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [link, settings.reception_enabled]);

  async function update(body: { reception_enabled?: boolean; rotate_token?: boolean }, done: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/guest-settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message);
      setSettings(data.settings);
      toast.success(done);
    } catch {
      toast.error("No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  }

  return (
    <section className="adm-panel h-fit space-y-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="adm-serif text-2xl">Link de recepción</h2>
          <p className="adm-help mt-1 text-sm">
            Para quien esté en la puerta. Abre el escáner sin cuenta ni contraseña; desactívalo cuando termine el evento.
          </p>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={settings.reception_enabled}
            disabled={saving}
            onChange={(e) =>
              void update({ reception_enabled: e.target.checked }, e.target.checked ? "Link de recepción activado" : "Link de recepción desactivado")
            }
          />
          Activo
        </label>
      </div>

      {!isPublished ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Publica la invitación para que los invitados reciban su QR al confirmar.
        </p>
      ) : null}

      {settings.reception_enabled ? (
        <>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element -- QR generado en el navegador
            <img src={qr} alt="QR del link de recepción" className="mx-auto w-44 rounded-lg bg-white p-2" />
          ) : null}
          <p className="adm-help text-center text-xs">Escanéalo con el teléfono de quien recibe, o mándale el link.</p>
          <p className="break-all rounded-lg bg-white/70 px-3 py-2 text-xs">{link}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy()} className="adm-button text-sm">
              Copiar link
            </button>
            <a href={link} target="_blank" rel="noreferrer" className="adm-ghost text-sm">
              Abrir
            </a>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (confirm("El link actual dejará de funcionar. ¿Crear uno nuevo?")) void update({ rotate_token: true }, "Link nuevo creado");
              }}
              className="adm-ghost text-sm"
            >
              Cambiar link
            </button>
          </div>
        </>
      ) : (
        <p className="adm-help text-sm">Desactivado: nadie puede abrir la recepción con el link.</p>
      )}
    </section>
  );
}
