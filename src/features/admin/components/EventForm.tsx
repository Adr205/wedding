"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { availableThemes } from "@/features/themes/registry";
import { FontSelector } from "@/features/admin/components/FontSelector";
import { BackgroundSelector } from "@/features/admin/components/BackgroundSelector";
import { PageBlocksEditor } from "@/features/admin/components/PageBlocksEditor";
import { EnvelopeEditor } from "@/features/admin/components/EnvelopeEditor";
import type { PageBlock } from "@/features/invitation/types/blocks";
import { mergeEnvelope, type EnvelopeConfig } from "@/features/invitation/types/envelope";
import { dateTimeLocalToIso, toDateTimeLocalValue } from "@/lib/dates";
import { PhonePreview } from "@/features/admin/preview/PhonePreview";
import { buildPreviewInvitation } from "@/features/admin/preview/buildPreviewInvitation";
import "@/features/admin/admin.css";

const TABS = [
  { key: "datos", label: "Datos" },
  { key: "estilo", label: "Estilo" },
  { key: "sobre", label: "Sobre" },
  { key: "secciones", label: "Secciones" },
  { key: "invitados", label: "Invitados" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

type EventFormProps = {
  mode: "create" | "edit";
  eventId?: string;
  initialValues: Record<string, unknown>;
  /** Contenido de la pestaña Invitados (vive fuera del formulario porque trae sus propios formularios). */
  guests?: ReactNode;
  /** Enlaces del evento (mesas, moderación, QR…) que van en la barra superior. */
  toolbar?: ReactNode;
  /** Música de la invitación: se guarda por su cuenta, aparte del formulario. */
  music?: ReactNode;
};

function ensureArray<T>(input: unknown): T[] {
  return Array.isArray(input) ? (input as T[]) : [];
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function isGlassValue(v: string | null): boolean {
  return v !== null && v.startsWith("rgba(");
}

function extractHexFromRgba(v: string): string {
  const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return "#ffffff";
  return "#" + [m[1], m[2], m[3]].map((n) => parseInt(n).toString(16).padStart(2, "0")).join("");
}

export function EventForm({ mode, eventId, initialValues, guests, toolbar, music }: EventFormProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("datos");
  const [replay, setReplay] = useState(0);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [cardBgGlass, setCardBgGlass] = useState<boolean>(() =>
    isGlassValue((initialValues.card_bg as string | null) ?? null),
  );

  const [form, setForm] = useState(() => ({
    slug: String(initialValues.slug ?? ""),
    event_type: String(initialValues.event_type ?? "wedding"),
    title: String(initialValues.title ?? ""),
    honoree_names: String(initialValues.honoree_names ?? ""),
    main_date: String(initialValues.main_date ?? new Date().toISOString()),
    timezone: String(initialValues.timezone ?? "America/Mexico_City"),
    is_published: Boolean(initialValues.is_published ?? false),
    theme_key: String(initialValues.theme_key ?? "elegant"),
    font_heading: String(initialValues.font_heading ?? "Great Vibes"),
    background_image_url: (initialValues.background_image_url as string | null) ?? null,
    default_background_key: (initialValues.default_background_key as string | null) ?? null,
    text_color: (initialValues.text_color as string | null) ?? null,
    card_bg: (initialValues.card_bg as string | null) ?? null,
    whatsapp_number: String(initialValues.whatsapp_number ?? "52"),
    message_template: String(
      initialValues.message_template ?? "Hola, confirmo mi asistencia a {{eventTitle}}.",
    ),
    envelope: mergeEnvelope(initialValues.envelope as EnvelopeConfig | undefined),
    blocks: ensureArray<PageBlock>(initialValues.blocks),
  }));

  // Copia de lo último guardado, para saber si hay cambios pendientes.
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(form));
  const dirty = JSON.stringify(form) !== savedSnapshot;

  useEffect(() => {
    if (!dirty) return;
    const message = "Tienes cambios sin guardar. ¿Salir de todos modos?";
    // Cerrar o recargar la pestaña.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    // Enlaces internos (menú, Mesas, Moderación…): Next navega sin recargar.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest("a");
      if (!link || link.target === "_blank" || event.metaKey || event.ctrlKey) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const endpoint = useMemo(() => {
    if (mode === "create") return "/api/admin/events";
    return `/api/admin/events/${eventId}`;
  }, [mode, eventId]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setSaving(true);

    try {
      const payload = {
        slug: form.slug,
        event_type: form.event_type,
        title: form.title,
        honoree_names: form.honoree_names,
        main_date: new Date(form.main_date).toISOString(),
        timezone: form.timezone,
        is_published: form.is_published,
        theme_key: form.theme_key,
        font_heading: form.font_heading,
        background_image_url: form.background_image_url || null,
        default_background_key: form.default_background_key || null,
        text_color: form.text_color || null,
        card_bg: form.card_bg || null,
        whatsapp_number: form.whatsapp_number,
        message_template: form.message_template,
        envelope: form.envelope,
        blocks: form.blocks.map((block, i) => ({ ...block, display_order: i })),
      };

      const res = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = (await res.json()) as { message?: string };
        const msg = data.message ?? "Error al guardar";
        setStatus(msg);
        toast.error(msg);
        return;
      }

      setSavedSnapshot(JSON.stringify(form));
      toast.success(
        mode === "create" ? "Invitación creada correctamente" : "Cambios guardados correctamente",
      );
      if (mode === "create") router.push("/admin/events");
      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "No se pudo guardar. Verifica los datos.";
      setStatus(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  // La vista previa se queda con el sobre abierto, salvo en la pestaña Sobre.
  const preview = useMemo(
    () => buildPreviewInvitation(form, { showEnvelope: tab === "sobre" }),
    [form, tab],
  );

  const visibleTabs = TABS.filter((t) => t.key !== "invitados" || guests);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Flechas, Inicio y Fin mueven entre pestañas (patrón de pestañas de WAI-ARIA).
  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys = visibleTabs.map((t) => t.key);
    const current = keys.indexOf(tab);
    const next =
      event.key === "ArrowRight" ? (current + 1) % keys.length
      : event.key === "ArrowLeft" ? (current - 1 + keys.length) % keys.length
      : event.key === "Home" ? 0
      : event.key === "End" ? keys.length - 1
      : -1;
    if (next < 0) return;
    event.preventDefault();
    setTab(keys[next]);
    tabRefs.current[keys[next]]?.focus();
  }

  function leave() {
    if (dirty && !window.confirm("Tienes cambios sin guardar. ¿Salir de todos modos?")) return;
    router.push("/admin/events");
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
      <div className="min-w-0">
        {/* Barra superior: título, enlaces y guardar */}
        <div className="sticky top-[3.6rem] z-30 -mx-4 border-b border-[var(--line)] bg-[var(--paper)]/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="adm-help">{mode === "create" ? "Nueva invitación" : "Editando"}</p>
              <h1 className="adm-serif truncate text-3xl leading-tight">{form.title || "Sin título"}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {toolbar}
              {dirty ? (
                <span className="flex items-center gap-1.5 text-sm text-[var(--ink-soft)]" role="status">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                  Cambios sin guardar
                </span>
              ) : null}
              <button type="submit" form="event-form" className="adm-button" disabled={saving}>
                {saving ? "Guardando…" : mode === "create" ? "Crear invitación" : "Guardar cambios"}
              </button>
            </div>
          </div>
          {status ? <p className="mt-2 text-sm text-[#b3261e]" role="alert">{status}</p> : null}
          <div role="tablist" aria-label="Secciones del editor" onKeyDown={onTabKeyDown} className="-mb-3 mt-3 flex gap-5 overflow-x-auto">
            {visibleTabs.map((t) => (
              <button
                key={t.key}
                ref={(el) => {
                  tabRefs.current[t.key] = el;
                }}
                type="button"
                role="tab"
                tabIndex={tab === t.key ? 0 : -1}
                id={`tab-${t.key}`}
                aria-selected={tab === t.key}
                aria-controls={`panel-${t.key}`}
                onClick={() => setTab(t.key)}
                className="adm-tab shrink-0"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <form id="event-form" onSubmit={onSubmit} className="pt-6">
          <section role="tabpanel" id="panel-datos" aria-labelledby="tab-datos" hidden={tab !== "datos"} className="space-y-6">
            <Panel title="La celebración" help="Lo que aparece en la portada de la invitación.">
            {/* ── Datos del evento ───────────────────────────── */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                URL de la invitación
                <div className="flex items-center gap-0 rounded-lg border border-zinc-300 overflow-hidden">
                  <span className="shrink-0 bg-zinc-100 px-3 py-2 text-sm text-zinc-500 border-r border-zinc-300">
                    /i/
                  </span>
                  <input
                    className="min-w-0 flex-1 border-0 p-2 font-mono tracking-wide focus:outline-none focus:ring-2 focus:ring-inset focus:ring-rose-300"
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        slug: e.target.value.replace(/[^a-zA-Z0-9-]/g, ""),
                      }))
                    }
                    placeholder="KSRC"
                    required
                  />
                </div>
                <p className="text-xs text-zinc-400">
                  Enlace público: <span className="font-mono text-zinc-600">/i/{form.slug || "…"}</span>
                  {" · "}Letras, números o guiones (ej. iniciales de los novios).
                </p>
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Tipo de evento
                <select
                  className="rounded-lg border border-zinc-300 p-2"
                  value={form.event_type}
                  onChange={(e) => setForm((prev) => ({ ...prev, event_type: e.target.value }))}
                >
                  <option value="wedding">Boda</option>
                  <option value="xv">XV Años</option>
                  <option value="other">Otro</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Título del evento
                <input
                  className="rounded-lg border border-zinc-300 p-2"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  required
                />
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Novios / Festejada
                <input
                  className="rounded-lg border border-zinc-300 p-2"
                  value={form.honoree_names}
                  onChange={(e) => setForm((prev) => ({ ...prev, honoree_names: e.target.value }))}
                  required
                />
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Fecha principal
                <input
                  type="datetime-local"
                  className="rounded-lg border border-zinc-300 p-2"
                  value={toDateTimeLocalValue(form.main_date)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      main_date: dateTimeLocalToIso(e.target.value) ?? prev.main_date,
                    }))
                  }
                  required
                />
              </label>

            </div>


            </Panel>
            <Panel title="Confirmaciones por WhatsApp" help="A este número llegan los mensajes de los invitados que confirman.">
            {/* ── RSVP config ────────────────────────────────── */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Número WhatsApp (RSVP)
                <input
                  className="rounded-lg border border-zinc-300 p-2"
                  value={form.whatsapp_number}
                  onChange={(e) => setForm((prev) => ({ ...prev, whatsapp_number: e.target.value }))}
                />
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Publicado
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    checked={form.is_published}
                    onChange={(e) => setForm((prev) => ({ ...prev, is_published: e.target.checked }))}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-zinc-500">Visible para invitados</span>
                </div>
              </label>
            </div>

            <label className="flex flex-col gap-1 text-sm">
              Plantilla de mensaje WhatsApp
              <textarea
                className="min-h-20 rounded-lg border border-zinc-300 p-2"
                value={form.message_template}
                onChange={(e) => setForm((prev) => ({ ...prev, message_template: e.target.value }))}
              />
            </label>


            </Panel>
          </section>

          <section role="tabpanel" id="panel-estilo" aria-labelledby="tab-estilo" hidden={tab !== "estilo"} className="space-y-6">
            <Panel title="Tema" help="Cambia papel, tinta y acentos de toda la invitación.">
              <div role="radiogroup" aria-label="Tema" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {availableThemes.map((theme) => (
                  <button
                    key={theme.key}
                    type="button"
                    role="radio"
                    aria-checked={form.theme_key === theme.key}
                    onClick={() => setForm((prev) => ({ ...prev, theme_key: theme.key }))}
                    className="adm-choice p-3 text-left"
                  >
                    <span
                      className="flex h-16 items-end gap-1.5 p-2"
                      style={{ background: theme.swatch.paper }}
                    >
                      <span className="h-7 flex-1" style={{ background: theme.swatch.sheet, boxShadow: `inset 0 0 0 1px ${theme.swatch.accent}40` }} />
                      <span className="h-3 w-3 rounded-full" style={{ background: theme.swatch.accent }} />
                      <span className="h-3 w-3 rounded-full" style={{ background: theme.swatch.ink }} />
                    </span>
                    <span className="adm-serif mt-2 block text-xl">{theme.name}</span>
                  </button>
                ))}
              </div>
            </Panel>
            <Panel title="Letra y fondo">
              <div className="space-y-6">
                <FontSelector
                  value={form.font_heading}
                  onChange={(key) => setForm((prev) => ({ ...prev, font_heading: key }))}
                />

                <BackgroundSelector
                  backgroundImageUrl={form.background_image_url}
                  defaultBackgroundKey={form.default_background_key}
                  onChangePreset={(key) => setForm((prev) => ({ ...prev, default_background_key: key }))}
                  onChangeCustomUrl={(url) => setForm((prev) => ({ ...prev, background_image_url: url || null }))}
                />

                {/* ── Colores ────────────────────────────────────── */}
                <div className="space-y-2 rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
                  <h3 className="font-semibold text-sm">Colores de la invitación</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Sobreescribe el color del texto y de las cards. Útil cuando el fondo dificulta la lectura.
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-sm flex items-center gap-2">
                        Color del texto
                        <input
                          type="color"
                          value={form.text_color ?? "#ffffff"}
                          onChange={(e) => setForm((prev) => ({ ...prev, text_color: e.target.value }))}
                          className="w-8 h-8 rounded cursor-pointer border border-zinc-300"
                        />
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          className="flex-1 rounded-lg border border-zinc-300 p-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
                          placeholder="#ffffff o rgba(…)"
                          value={form.text_color ?? ""}
                          onChange={(e) => setForm((prev) => ({ ...prev, text_color: e.target.value || null }))}
                        />
                        {form.text_color ? (
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, text_color: null }))}
                            className="rounded-lg border border-zinc-300 px-2 text-xs hover:bg-zinc-100 dark:border-zinc-600"
                          >
                            Quitar
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-sm flex items-center gap-2">
                        Fondo de cards
                        <input
                          type="color"
                          value={form.card_bg ? (isGlassValue(form.card_bg) ? extractHexFromRgba(form.card_bg) : form.card_bg) : "#ffffff"}
                          onChange={(e) => {
                            const hex = e.target.value;
                            setForm((prev) => ({ ...prev, card_bg: cardBgGlass ? hexToRgba(hex, 0.4) : hex }));
                          }}
                          className="w-8 h-8 rounded cursor-pointer border border-zinc-300"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded"
                          checked={cardBgGlass}
                          onChange={(e) => {
                            const glass = e.target.checked;
                            setCardBgGlass(glass);
                            if (form.card_bg) {
                              const hex = isGlassValue(form.card_bg)
                                ? extractHexFromRgba(form.card_bg)
                                : form.card_bg;
                              setForm((prev) => ({ ...prev, card_bg: glass ? hexToRgba(hex, 0.4) : hex }));
                            }
                          }}
                        />
                        Mantener efecto de vidrio (translúcido)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          className="flex-1 rounded-lg border border-zinc-300 p-2 text-sm dark:border-zinc-600 dark:bg-zinc-800"
                          placeholder="rgba(255,255,255,0.4)"
                          value={form.card_bg ?? ""}
                          onChange={(e) => setForm((prev) => ({ ...prev, card_bg: e.target.value || null }))}
                        />
                        {form.card_bg ? (
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, card_bg: null }))}
                            className="rounded-lg border border-zinc-300 px-2 text-xs hover:bg-zinc-100 dark:border-zinc-600"
                          >
                            Quitar
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>


              </div>
            </Panel>
          </section>

          <section role="tabpanel" id="panel-sobre" aria-labelledby="tab-sobre" hidden={tab !== "sobre"} className="space-y-6">
            <EnvelopeEditor
              value={form.envelope}
              onChange={(envelope) => setForm((prev) => ({ ...prev, envelope }))}
            />
            {music}


          </section>

          <section role="tabpanel" id="panel-secciones" aria-labelledby="tab-secciones" hidden={tab !== "secciones"} className="space-y-6">
            <PageBlocksEditor
              blocks={form.blocks}
              onChange={(blocks) => setForm((prev) => ({ ...prev, blocks }))}
            />


          </section>
        </form>

        {guests ? (
          <section role="tabpanel" id="panel-invitados" aria-labelledby="tab-invitados" hidden={tab !== "invitados"} className="pt-6">
            {guests}
          </section>
        ) : null}

        <div className="flex justify-start py-8">
          <button type="button" onClick={leave} className="adm-ghost">
            Volver a mis invitaciones
          </button>
        </div>
      </div>

      {/* Vista previa en vivo */}
      <aside className="mt-10 lg:mt-0" aria-label="Vista previa">
        <div className="flex flex-col items-center gap-3 lg:sticky lg:top-[4.6rem]">
          <PhonePreview invitation={preview} replay={replay} />
          <div className="flex items-center gap-2">
            <p className="adm-help">Vista previa en vivo</p>
            {form.envelope.enabled ? (
              <button
                type="button"
                className="adm-ghost min-h-9 text-sm"
                onClick={() => {
                  setTab("sobre");
                  setReplay((n) => n + 1);
                }}
              >
                Ver el sobre
              </button>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}

function Panel({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return (
    <div className="adm-panel">
      <h2 className="adm-serif text-2xl leading-tight">{title}</h2>
      {help ? <p className="adm-help mt-1">{help}</p> : null}
      <div className="mt-5">{children}</div>
    </div>
  );
}
