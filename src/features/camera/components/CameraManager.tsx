"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { AdminPhoto, CameraAdminData } from "../admin";
import { ZipBuilder } from "../client/zip";
import { zonedWallTimeToUtc } from "../schedule";

const PAGE = 60;
/** Fotos por ZIP: lotes de unos cientos de MB para no pasar los 4 GB ni saturar la memoria. */
const ZIP_BATCH = 250;

type Props = { eventId: string; initial: CameraAdminData; origin: string };

const STATE_LABEL: Record<CameraAdminData["state"], string> = {
  disabled: "Apagada",
  before: "Programada",
  open: "Abierta ahora",
  revealed: "Cerrada y revelada",
};

/** ISO → valor de <input type="datetime-local"> en la zona del evento. */
function toLocalInput(iso: string, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Valor de <input type="datetime-local"> (hora del evento) → ISO. */
function fromLocalInput(value: string, tz: string) {
  const [d, t] = value.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  return zonedWallTimeToUtc(y, m, day, h, min, tz).toISOString();
}

function slugify(v: string) {
  return v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim();
}

export function CameraManager({ eventId, initial, origin }: Props) {
  const [data, setData] = useState(initial);
  const tz = data.event.timezone || "America/Mexico_City";
  const fmt = useCallback(
    (iso: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, ...opts }).format(new Date(iso)),
    [tz],
  );

  // ── Ajustes ─────────────────────────────────────────────────────────────
  const [enabled, setEnabled] = useState(data.settings.enabled);
  const [shots, setShots] = useState(String(data.settings.shots_per_person));
  const [custom, setCustom] = useState(Boolean(data.settings.opens_at || data.settings.closes_at));
  const [opens, setOpens] = useState(toLocalInput(data.opensAt, tz));
  const [closes, setCloses] = useState(toLocalInput(data.closesAt, tz));
  const [saving, setSaving] = useState(false);

  async function save() {
    const n = Number(shots);
    if (!Number.isInteger(n) || n < 1 || n > 200) {
      toast.error("Las fotos por persona deben ser entre 1 y 200.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/camera`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          shots_per_person: n,
          opens_at: custom ? fromLocalInput(opens, tz) : null,
          closes_at: custom ? fromLocalInput(closes, tz) : null,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(j.message ?? "No se pudo guardar.");
        return;
      }
      setData(j as CameraAdminData);
      toast.success("Cámara guardada.");
    } finally {
      setSaving(false);
    }
  }

  // ── QR de mesa ──────────────────────────────────────────────────────────
  const tableUrl = `${origin}/i/${data.event.slug}/camara`;
  const [qr, setQr] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toString(tableUrl, { type: "svg", margin: 1, color: { dark: "#1c1917", light: "#ffffff" } })
      .then((svg) => alive && setQr(svg))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [tableUrl]);

  function printCard() {
    const w = window.open("", "_blank", "width=480,height=640");
    if (!w) return;
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tarjeta de mesa</title>
<style>body{margin:0;font-family:Georgia,serif;color:#1c1917;display:grid;place-items:center;min-height:100vh}
.card{width:9cm;padding:1cm;border:1px solid #d6cfc4;text-align:center}
h1{font-weight:400;font-size:26px;margin:0 0 6px}p{font-family:system-ui,sans-serif;font-size:13px;line-height:1.45;margin:0 0 14px;color:#57534e}
svg{width:5.5cm;height:5.5cm}</style></head><body><div class="card"><h1>${data.event.event_type === "wedding" ? "Cámara de la boda" : data.event.event_type === "xv" ? "Cámara de la fiesta" : "Cámara del evento"}</h1>
<p>Escanea, escribe tu nombre y toma ${data.settings.shots_per_person} fotos. Se revelan al día siguiente.</p>${qr}</div>
<script>window.onload=()=>{window.print()}</script></body></html>`);
    w.document.close();
  }

  async function copyLink() {
    await navigator.clipboard.writeText(tableUrl).catch(() => {});
    toast.success("Link copiado.");
  }

  // ── Galería ─────────────────────────────────────────────────────────────
  const [guest, setGuest] = useState("");
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showFilm, setShowFilm] = useState(true);
  const [viewing, setViewing] = useState<AdminPhoto | null>(null);

  const load = useCallback(
    async (offset: number) => {
      setLoading(true);
      try {
        const q = new URLSearchParams({ offset: String(offset), limit: String(PAGE) });
        if (guest) q.set("guest", guest);
        const res = await fetch(`/api/admin/events/${eventId}/camera/photos?${q}`, { cache: "no-store" });
        const j = await res.json();
        if (!res.ok) return;
        setTotal(j.total);
        setPhotos((prev) => (offset === 0 ? j.photos : [...prev, ...j.photos]));
      } finally {
        setLoading(false);
      }
    },
    [eventId, guest],
  );

  useEffect(() => {
    const id = setTimeout(() => void load(0), 0);
    return () => clearTimeout(id);
  }, [load]);

  async function toggleHidden(p: AdminPhoto) {
    const res = await fetch(`/api/admin/events/${eventId}/camera/photos/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hidden: !p.hidden }),
    });
    if (!res.ok) return toast.error("No se pudo actualizar.");
    setPhotos((list) => list.map((x) => (x.id === p.id ? { ...x, hidden: !p.hidden } : x)));
    setViewing((v) => (v?.id === p.id ? { ...v, hidden: !p.hidden } : v));
  }

  async function remove(p: AdminPhoto) {
    if (!window.confirm("¿Borrar esta foto? No se puede recuperar.")) return;
    const res = await fetch(`/api/admin/events/${eventId}/camera/photos/${p.id}`, { method: "DELETE" });
    if (!res.ok) return toast.error("No se pudo borrar.");
    setPhotos((list) => list.filter((x) => x.id !== p.id));
    setTotal((n) => n - 1);
    setViewing(null);
  }

  // ── Descarga en ZIP ─────────────────────────────────────────────────────
  const [zipping, setZipping] = useState<string | null>(null);

  async function downloadZip() {
    setZipping("Preparando…");
    try {
      const all: AdminPhoto[] = [];
      for (let offset = 0; ; offset += 200) {
        const q = new URLSearchParams({ offset: String(offset), limit: "200" });
        if (guest) q.set("guest", guest);
        const res = await fetch(`/api/admin/events/${eventId}/camera/photos?${q}`, { cache: "no-store" });
        const j = await res.json();
        if (!res.ok) throw new Error();
        all.push(...j.photos);
        if (all.length >= j.total || j.photos.length === 0) break;
      }
      const parts = Math.ceil(all.length / ZIP_BATCH);
      const base = slugify(data.event.title) || "fotos";
      let done = 0;

      for (let part = 0; part < parts; part++) {
        const zip = new ZipBuilder();
        for (const p of all.slice(part * ZIP_BATCH, (part + 1) * ZIP_BATCH)) {
          const when = toLocalInput(p.takenAt, tz).replace("T", " ").replace(":", "-");
          const name = `${when} - ${slugify(p.guestName)} - ${p.id.slice(0, 6)}`;
          const files = [{ url: p.url, file: `${name}.jpg` }, ...(p.filteredUrl ? [{ url: p.filteredUrl, file: `pelicula/${name}.jpg` }] : [])];
          for (const f of files) {
            const res = await fetch(f.url);
            if (res.ok) zip.add(f.file, new Uint8Array(await res.arrayBuffer()), new Date(p.takenAt));
          }
          done++;
          setZipping(`Descargando ${done} de ${all.length}…`);
        }
        const url = URL.createObjectURL(zip.toBlob());
        const a = document.createElement("a");
        a.href = url;
        a.download = parts > 1 ? `${base} - camara ${part + 1} de ${parts}.zip` : `${base} - camara.zip`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
    } catch {
      toast.error("No se pudo armar el ZIP. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setZipping(null);
    }
  }

  const participating = data.guests.length;
  const defaultLabel = `${fmt(data.defaultOpensAt, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} a ${fmt(data.defaultClosesAt, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`;

  return (
    <div className="space-y-8">
      {!data.event.is_published ? (
        <p className="adm-panel adm-help border-[var(--accent)]">
          La invitación no está publicada. La cámara solo funciona cuando la publiques.
        </p>
      ) : null}

      {/* Resumen */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="adm-panel">
          <p className="adm-help">Estado</p>
          <p className="adm-serif mt-1 text-3xl">{STATE_LABEL[data.state]}</p>
        </div>
        <div className="adm-panel">
          <p className="adm-help">Fotos tomadas</p>
          <p className="adm-serif mt-1 text-3xl">{data.totalPhotos}</p>
        </div>
        <div className="adm-panel">
          <p className="adm-help">Invitados que tomaron fotos</p>
          <p className="adm-serif mt-1 text-3xl">
            {participating} <span className="text-lg text-[var(--ink-soft)]">de {data.totalGuests}</span>
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Ajustes */}
        <section className="adm-panel space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="adm-serif text-2xl">Ajustes</h2>
              <p className="adm-help mt-1">Cada invitado tiene su rollo, y uno más por cada acompañante confirmado.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="Activar la cámara"
              className="adm-switch mt-1 shrink-0"
              onClick={() => setEnabled((v) => !v)}
            >
              <span />
            </button>
          </div>

          <label className="grid max-w-[12rem] gap-1.5 text-sm">
            Fotos por persona
            <input type="number" inputMode="numeric" min={1} max={200} value={shots} onChange={(e) => setShots(e.target.value)} />
          </label>

          <fieldset className="space-y-3">
            <legend className="text-sm">Horario</legend>
            <label className="flex items-start gap-2.5 text-sm">
              <input type="radio" name="cam-window" checked={!custom} onChange={() => setCustom(false)} className="mt-1" />
              <span>
                Automático
                <span className="adm-help block">2 horas antes del evento hasta las 6 a. m. del día siguiente: {defaultLabel}.</span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm">
              <input type="radio" name="cam-window" checked={custom} onChange={() => setCustom(true)} className="mt-1" />
              <span>Personalizado</span>
            </label>
            {custom ? (
              <div className="grid gap-3 pl-7 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  Se abre
                  <input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Se cierra y se revela
                  <input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} />
                </label>
                <p className="adm-help sm:col-span-2">Horas de la zona del evento ({tz}).</p>
              </div>
            ) : null}
          </fieldset>

          <button type="button" className="adm-button" onClick={() => void save()} disabled={saving}>
            {saving ? "Guardando…" : "Guardar ajustes"}
          </button>
        </section>

        {/* Cómo entran */}
        <section className="adm-panel space-y-4">
          <h2 className="adm-serif text-2xl">Cómo entran tus invitados</h2>
          <p className="adm-help">
            Con su link personal de la invitación aparece el botón de la cámara mientras está abierta. También pueden escanear este QR en
            las mesas y escribir su nombre como está en tu lista.
          </p>
          <div className="flex items-center gap-4">
            <div className="w-32 shrink-0 bg-white p-1" aria-label="QR de la cámara para las mesas" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="flex flex-col gap-2">
              <button type="button" className="adm-ghost text-sm" onClick={printCard} disabled={!qr}>
                Imprimir tarjeta de mesa
              </button>
              <button type="button" className="adm-ghost text-sm" onClick={() => void copyLink()}>
                Copiar link
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Galería */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="adm-serif text-3xl">Fotos</h2>
            <p className="adm-help mt-1">Solo tú las ves. Las ocultas no aparecen en el rollo del invitado.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select value={guest} onChange={(e) => setGuest(e.target.value)} aria-label="Filtrar por invitado">
              <option value="">Todos los invitados</option>
              {data.guests.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.photos})
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={showFilm} onChange={(e) => setShowFilm(e.target.checked)} />
              Ver con filtro
            </label>
            <button type="button" className="adm-button" onClick={() => void downloadZip()} disabled={!!zipping || total === 0}>
              {zipping ?? `Descargar ${total} en ZIP`}
            </button>
          </div>
        </div>

        {photos.length === 0 && !loading ? (
          <p className="adm-panel adm-help">Todavía no hay fotos. Aparecerán aquí en cuanto tus invitados empiecen a tomarlas.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {photos.map((p) => (
              <li key={p.id} className="relative">
                <button type="button" onClick={() => setViewing(p)} className="block aspect-[3/4] w-full overflow-hidden bg-[var(--line)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal */}
                  <img
                    src={(showFilm && p.filteredUrl) || p.url}
                    alt={`Foto de ${p.guestName}`}
                    loading="lazy"
                    className={`h-full w-full object-cover ${p.hidden ? "opacity-35" : ""}`}
                  />
                </button>
                <p className="mt-1 truncate text-xs text-[var(--ink-soft)]">
                  {p.guestName} · {fmt(p.takenAt, { hour: "numeric", minute: "2-digit" })}
                  {p.hidden ? " · oculta" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}

        {photos.length < total ? (
          <div className="text-center">
            <button type="button" className="adm-ghost" onClick={() => void load(photos.length)} disabled={loading}>
              {loading ? "Cargando…" : `Ver más (${total - photos.length})`}
            </button>
          </div>
        ) : null}
      </section>

      {viewing ? (
        <div role="dialog" aria-modal aria-label={`Foto de ${viewing.guestName}`} className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4" onClick={() => setViewing(null)}>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-white" onClick={(e) => e.stopPropagation()}>
            <p>
              {viewing.guestName} · {fmt(viewing.takenAt, { weekday: "short", hour: "numeric", minute: "2-digit" })}
            </p>
            <div className="flex gap-2">
              <a href={(showFilm && viewing.filteredUrl) || viewing.url} target="_blank" rel="noreferrer" className="adm-ghost bg-white text-sm text-neutral-900">
                Abrir original
              </a>
              <button type="button" className="adm-ghost bg-white text-sm text-neutral-900" onClick={() => void toggleHidden(viewing)}>
                {viewing.hidden ? "Mostrar" : "Ocultar"}
              </button>
              <button type="button" className="adm-ghost bg-white text-sm text-neutral-900" onClick={() => void remove(viewing)}>
                Borrar
              </button>
              <button type="button" className="adm-ghost bg-white text-sm text-neutral-900" onClick={() => setViewing(null)}>
                Cerrar
              </button>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal */}
          <img src={(showFilm && viewing.filteredUrl) || viewing.url} alt="" className="mt-4 min-h-0 flex-1 object-contain" />
        </div>
      ) : null}
    </div>
  );
}
