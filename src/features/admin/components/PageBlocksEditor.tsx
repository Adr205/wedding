"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  type PageBlock,
  type BlockType,
  type BlockAnimation,
  BLOCK_LABELS,
  BLOCK_GROUPS,
  BLOCK_HINTS,
  ANIMATION_LABELS,
  CHILD_BLOCK_TYPES,
  type GalleryImage,
  type ScheduleItem,
  type SubEventItem,
  type GiftItem,
  type HotelItem,
  DEFAULT_DRESS_CODE_NOTE,
  DEFAULT_GIFT_ENVELOPES_MESSAGE,
} from "@/features/invitation/types/blocks";
import { GalleryManager, type GalleryItem } from "@/features/admin/components/GalleryManager";
import { ImageUploadButton } from "@/features/admin/components/ImageUploadButton";
import { dateTimeLocalToIso, toDateTimeLocalValue } from "@/lib/dates";

// ── Helpers ─────────────────────────────────────────────────────────────────

function toIsoOrNull(local: string) {
  return dateTimeLocalToIso(local);
}

function defaultConfig(type: BlockType): Record<string, unknown> {
  switch (type) {
    case "hero":         return {};
    case "countdown":    return { style: "numbers" };
    case "quote":        return { text: "", author: "" };
    case "text":         return { heading: "", body: "", alignment: "center" };
    case "photo":        return { image_url: "", caption: "", display: "full-width", height: "md" };
    case "gallery":      return { images: [], layout: "grid", columns: 3 };
    case "schedule":     return { title: "Itinerario", items: [] };
    case "location":     return { label: "", address: "", maps_url: "", starts_at: null, show_map: false };
    case "hotels":       return {
      title: "Hospedaje",
      message: "Contamos con código de descuento en hoteles cercanos. La reservación y el pago son por cuenta de cada invitado.",
      items: [{ name: "", address: "", url: "", discount_code: "" }],
    };
    case "parents":      return {
      title: "Con la bendición de",
      bride_label: "Padres de la novia",
      bride_parent_1: "",
      bride_parent_2: "",
      groom_label: "Padres del novio",
      groom_parent_1: "",
      groom_parent_2: "",
    };
    case "kids_policy":  return { title: "", allowed: true, message: "" };
    case "rsvp":         return { title: "", subtitle: "" };
    case "divider":      return { style: "ornament" };
    case "dress_code":   return { title: "", description: "", note: DEFAULT_DRESS_CODE_NOTE, colors: [] };
    case "gift_registry":return { title: "", items: [] };
    case "gift_envelopes": return {
      title: "Mesa de regalos",
      message: DEFAULT_GIFT_ENVELOPES_MESSAGE,
    };
    case "video":        return { url: "", title: "", aspect: "16:9" };
    case "subevents":    return { title: "Nuestros eventos", items: [] };
    case "guestbook":    return { title: "Libro de mensajes", subtitle: "" };
    case "guest_gallery":return { title: "Comparte tus fotos", subtitle: "" };
    case "grid":         return { title: "", columns: 2, gap: "md", align: "start", justify: "start", children: [] };
    case "flex":         return { title: "", gap: "md", align: "center", justify: "center", children: [] };
  }
}

// Los campos toman su estilo de admin.css (.adm input/select/textarea).
function inp(cls = "") {
  return `w-full min-w-0 ${cls}`;
}

// ── Animation selector — shared ─────────────────────────────────────────────

function AnimationSelect({ value, onChange }: { value?: BlockAnimation; onChange: (v: BlockAnimation) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      Animación al aparecer
      <select
        className={inp()}
        value={value ?? "none"}
        onChange={(e) => onChange(e.target.value as BlockAnimation)}
      >
        {(Object.keys(ANIMATION_LABELS) as BlockAnimation[]).map((k) => (
          <option key={k} value={k}>{ANIMATION_LABELS[k]}</option>
        ))}
      </select>
    </label>
  );
}

// ── Mini nested block editor (for grid/flex containers) ────────────────────

function MiniBlocksEditor({
  blocks,
  onChange,
}: {
  blocks: PageBlock[];
  onChange: (b: PageBlock[]) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);

  function addChild(type: BlockType) {
    onChange([...blocks, { block_type: type, config: defaultConfig(type), display_order: blocks.length, enabled: true }]);
    setShowAdd(false);
  }
  function removeChild(i: number) { onChange(blocks.filter((_, idx) => idx !== i)); }
  function updateChild(i: number, config: Record<string, unknown>) {
    onChange(blocks.map((b, idx) => idx === i ? { ...b, config } : b));
  }

  return (
    <div className="space-y-2 border-l-2 border-zinc-200 pl-3 dark:border-zinc-700">
      <p className="text-xs font-medium text-zinc-500">Bloques hijos</p>
      {blocks.map((block, i) => (
        <div key={i} className="rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium flex-1">{BLOCK_LABELS[block.block_type]}</span>
            <button type="button" onClick={() => removeChild(i)} className="text-rose-400 hover:text-rose-600 text-xs">✕</button>
          </div>
          <ConfigPanel block={block} onChange={(cfg) => updateChild(i, cfg)} depth={1} />
        </div>
      ))}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50 dark:border-zinc-600"
        >
          + Agregar hijo
        </button>
        {showAdd ? (
          <div className="absolute left-0 top-full mt-1 z-10 w-44 rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
            {CHILD_BLOCK_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => addChild(type)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 first:rounded-t-xl last:rounded-b-xl"
              >
                {BLOCK_LABELS[type]}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ── Per-block config panels ──────────────────────────────────────────────────

function ConfigPanel({
  block,
  onChange,
  depth = 0,
}: {
  block: PageBlock;
  onChange: (config: Record<string, unknown>) => void;
  depth?: number;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cfg = block.config as any;
  const set = useCallback(
    (key: string, value: unknown) => onChange({ ...cfg, [key]: value }),
    [cfg, onChange],
  );

  switch (block.block_type) {
    case "hero":
      return (
        <div className="space-y-2">
          <p className="adm-help">
            La portada usa el título, los nombres y la fecha de la pestaña Datos.
          </p>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.show_date_pill !== false}
              onChange={(e) => set("show_date_pill", e.target.checked)}
              className="rounded"
            />
            Mostrar fecha como pastilla
          </label>
        </div>
      );

    case "countdown":
      return (
        <label className="flex flex-col gap-1 text-sm">
          Estilo
          <select className={inp()} value={cfg.style ?? "numbers"} onChange={(e) => set("style", e.target.value)}>
            <option value="numbers">Números grandes</option>
            <option value="minimal">Minimalista</option>
          </select>
        </label>
      );

    case "quote":
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Frase
            <textarea className={inp("min-h-16")} placeholder="Escribe la frase…" value={cfg.text ?? ""} onChange={(e) => set("text", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Autor (opcional)
            <input className={inp()} placeholder="— Autor" value={cfg.author ?? ""} onChange={(e) => set("author", e.target.value)} />
          </label>
        </div>
      );

    case "text":
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título
            <input className={inp()} placeholder="Título" value={cfg.heading ?? ""} onChange={(e) => set("heading", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Contenido
            <textarea className={inp("min-h-20")} placeholder="Texto…" value={cfg.body ?? ""} onChange={(e) => set("body", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Alineación
            <select className={inp()} value={cfg.alignment ?? "center"} onChange={(e) => set("alignment", e.target.value)}>
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </label>
        </div>
      );

    case "photo":
      return (
        <div className="space-y-2">
          <ImageUploadButton value={cfg.image_url ?? ""} onChange={(url) => set("image_url", url)} />
          <label className="flex flex-col gap-1 text-sm">
            Pie de foto (opcional)
            <input className={inp()} placeholder="Descripción…" value={cfg.caption ?? ""} onChange={(e) => set("caption", e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Modo
              <select className={inp()} value={cfg.display ?? "full-width"} onChange={(e) => set("display", e.target.value)}>
                <option value="full-width">Ancho completo</option>
                <option value="contained">Contenida</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Altura
              <select className={inp()} value={cfg.height ?? "md"} onChange={(e) => set("height", e.target.value)}>
                <option value="sm">Pequeña</option>
                <option value="md">Mediana</option>
                <option value="lg">Grande</option>
              </select>
            </label>
          </div>
        </div>
      );

    case "gallery": {
      const images: GalleryImage[] = cfg.images ?? [];
      const galleryItems: GalleryItem[] = images.map((img, i) => ({
        image_url: img.image_url,
        caption: img.caption ?? undefined,
        display_order: i,
      }));
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Diseño
              <select className={inp()} value={cfg.layout ?? "grid"} onChange={(e) => set("layout", e.target.value)}>
                <option value="grid">Cuadrícula</option>
                <option value="carousel">Carrusel</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Columnas
              <select className={inp()} value={String(cfg.columns ?? 3)} onChange={(e) => set("columns", Number(e.target.value))}>
                {["1","2","3","4"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <GalleryManager
            items={galleryItems}
            onChange={(items) => set("images", items.map((g) => ({ image_url: g.image_url, caption: g.caption })))}
          />
        </div>
      );
    }

    case "schedule": {
      const items: ScheduleItem[] = cfg.items ?? [];
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título
            <input className={inp()} placeholder="Itinerario" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          {items.map((item, i) => (
            <div key={i} className="rounded-lg border border-zinc-200 bg-zinc-50 p-2 space-y-2 dark:border-zinc-700 dark:bg-zinc-800">
              <div className="flex gap-2">
                <input className={inp("flex-1")} placeholder="Título" value={item.title}
                  onChange={(e) => set("items", items.map((s, idx) => idx === i ? { ...s, title: e.target.value } : s))} />
                <button type="button" onClick={() => set("items", items.filter((_, idx) => idx !== i))}
                  className="rounded-lg border border-zinc-300 px-2 text-xs hover:bg-zinc-100 dark:border-zinc-600">✕</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="datetime-local" className={inp()} value={toDateTimeLocalValue(item.starts_at)}
                  onChange={(e) => set("items", items.map((s, idx) => idx === i ? { ...s, starts_at: toIsoOrNull(e.target.value) ?? s.starts_at } : s))} />
                <input type="datetime-local" className={inp()} value={toDateTimeLocalValue(item.ends_at)}
                  onChange={(e) => set("items", items.map((s, idx) => idx === i ? { ...s, ends_at: toIsoOrNull(e.target.value) } : s))} />
              </div>
              <textarea className={inp("w-full")} placeholder="Detalles (opcional)" value={item.details ?? ""}
                onChange={(e) => set("items", items.map((s, idx) => idx === i ? { ...s, details: e.target.value } : s))} />
            </div>
          ))}
          <button type="button" className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-600"
            onClick={() => set("items", [...items, { title: "", starts_at: new Date().toISOString(), ends_at: null, details: "" }])}>
            + Agregar momento
          </button>
        </div>
      );
    }

    case "subevents": {
      const items: SubEventItem[] = cfg.items ?? [];
      const patch = (i: number, changes: Partial<SubEventItem>) =>
        set("items", items.map((s, idx) => (idx === i ? { ...s, ...changes } : s)));
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título de la sección
            <input className={inp()} placeholder="Nuestros eventos" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          {items.map((item, i) => (
            <div key={i} className="rounded-lg border border-zinc-200 bg-zinc-50 p-2 space-y-2 dark:border-zinc-700 dark:bg-zinc-800">
              <div className="flex gap-2">
                <input className={inp("w-16")} placeholder="⛪" value={item.emoji ?? ""}
                  onChange={(e) => patch(i, { emoji: e.target.value })} />
                <input className={inp("flex-1")} placeholder="Nombre (Ej. Ceremonia religiosa)" value={item.name}
                  onChange={(e) => patch(i, { name: e.target.value })} />
                <button type="button" onClick={() => set("items", items.filter((_, idx) => idx !== i))}
                  className="rounded-lg border border-zinc-300 px-2 text-xs hover:bg-zinc-100 dark:border-zinc-600">✕</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="datetime-local" className={inp()} value={toDateTimeLocalValue(item.starts_at)}
                  onChange={(e) => patch(i, { starts_at: toIsoOrNull(e.target.value) ?? item.starts_at })} />
                <input type="datetime-local" className={inp()} value={toDateTimeLocalValue(item.ends_at)}
                  onChange={(e) => patch(i, { ends_at: toIsoOrNull(e.target.value) })} />
              </div>
              <input className={inp("w-full")} placeholder="Lugar (Ej. Parroquia San José)" value={item.location_label ?? ""}
                onChange={(e) => patch(i, { location_label: e.target.value })} />
              <input className={inp("w-full")} placeholder="Dirección" value={item.address ?? ""}
                onChange={(e) => patch(i, { address: e.target.value })} />
              <input className={inp("w-full")} placeholder="URL de Google Maps (opcional)" value={item.maps_url ?? ""}
                onChange={(e) => patch(i, { maps_url: e.target.value })} />
              <input className={inp("w-full")} placeholder="Código de vestimenta (opcional)" value={item.dress_code ?? ""}
                onChange={(e) => patch(i, { dress_code: e.target.value })} />
            </div>
          ))}
          <button type="button" className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-600"
            onClick={() => set("items", [...items, { name: "", emoji: "", starts_at: new Date().toISOString(), ends_at: null, location_label: "", address: "", maps_url: "", dress_code: "" }])}>
            + Agregar evento
          </button>
        </div>
      );
    }

    case "guestbook":
    case "guest_gallery": {
      const hint = block.block_type === "guestbook"
        ? "Los mensajes de los invitados se aprueban en la pestaña “Moderación”."
        : "Las fotos que suban los invitados se aprueban en la pestaña “Moderación”.";
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título
            <input className={inp()} value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Subtítulo
            <input className={inp()} value={cfg.subtitle ?? ""} onChange={(e) => set("subtitle", e.target.value)} />
          </label>
          <p className="text-xs text-zinc-400">{hint}</p>
        </div>
      );
    }

    case "hotels": {
      const items: HotelItem[] = cfg.items ?? [];
      const patchHotel = (i: number, next: Partial<HotelItem>) =>
        set("items", items.map((item, idx) => (idx === i ? { ...item, ...next } : item)));
      return (
        <div className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input className={inp()} placeholder="Hospedaje" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Mensaje (opcional)
            <textarea
              className={inp("min-h-20")}
              placeholder="Contamos con código de descuento en hoteles cercanos. La reservación y el pago son por cuenta de cada invitado."
              value={cfg.message ?? ""}
              onChange={(e) => set("message", e.target.value)}
            />
          </label>
          {items.map((item, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-500">Hotel {i + 1}</p>
                <button
                  type="button"
                  onClick={() => set("items", items.filter((_, idx) => idx !== i))}
                  className="text-xs text-zinc-400 hover:text-zinc-700"
                >
                  ✕
                </button>
              </div>
              <input className={inp("w-full")} placeholder="Nombre del hotel" value={item.name}
                onChange={(e) => patchHotel(i, { name: e.target.value })} />
              <input className={inp("w-full")} placeholder="Dirección" value={item.address}
                onChange={(e) => patchHotel(i, { address: e.target.value })} />
              <input className={inp("w-full")} placeholder="URL (reservación o Maps)" value={item.url ?? ""}
                onChange={(e) => patchHotel(i, { url: e.target.value })} />
              <input className={inp("w-full")} placeholder="Código de descuento" value={item.discount_code ?? ""}
                onChange={(e) => patchHotel(i, { discount_code: e.target.value })} />
            </div>
          ))}
          <button
            type="button"
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-600"
            onClick={() => set("items", [...items, { name: "", address: "", url: "", discount_code: "" }])}
          >
            + Agregar hotel
          </button>
        </div>
      );
    }

    case "parents":
      return (
        <div className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input className={inp()} placeholder="Con la bendición de" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <div className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
            <label className="flex flex-col gap-1 text-sm">
              Etiqueta — novia
              <input className={inp()} placeholder="Padres de la novia" value={cfg.bride_label ?? ""} onChange={(e) => set("bride_label", e.target.value)} />
            </label>
            <input className={inp("w-full")} placeholder="Nombre del padre o madre" value={cfg.bride_parent_1 ?? ""}
              onChange={(e) => set("bride_parent_1", e.target.value)} />
            <input className={inp("w-full")} placeholder="Nombre del padre o madre" value={cfg.bride_parent_2 ?? ""}
              onChange={(e) => set("bride_parent_2", e.target.value)} />
          </div>
          <div className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
            <label className="flex flex-col gap-1 text-sm">
              Etiqueta — novio
              <input className={inp()} placeholder="Padres del novio" value={cfg.groom_label ?? ""} onChange={(e) => set("groom_label", e.target.value)} />
            </label>
            <input className={inp("w-full")} placeholder="Nombre del padre o madre" value={cfg.groom_parent_1 ?? ""}
              onChange={(e) => set("groom_parent_1", e.target.value)} />
            <input className={inp("w-full")} placeholder="Nombre del padre o madre" value={cfg.groom_parent_2 ?? ""}
              onChange={(e) => set("groom_parent_2", e.target.value)} />
          </div>
        </div>
      );

    case "kids_policy":
      return (
        <div className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input
              className={inp()}
              placeholder={cfg.allowed !== false ? "Los niños son bienvenidos" : "Evento solo para adultos"}
              value={cfg.title ?? ""}
              onChange={(e) => set("title", e.target.value)}
            />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm">¿Se aceptan niños?</legend>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name={`kids_policy_allowed-${block.id ?? block.display_order}-${depth}`}
                checked={cfg.allowed !== false}
                onChange={() => set("allowed", true)}
                className="rounded-full"
              />
              Sí, los niños son bienvenidos
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="radio"
                name={`kids_policy_allowed-${block.id ?? block.display_order}-${depth}`}
                checked={cfg.allowed === false}
                onChange={() => set("allowed", false)}
                className="rounded-full"
              />
              No, celebración solo para adultos
            </label>
          </fieldset>
          <label className="flex flex-col gap-1 text-sm">
            Mensaje (opcional)
            <textarea
              className={inp("min-h-20")}
              placeholder={
                cfg.allowed !== false
                  ? "Los niños son bienvenidos a celebrar con nosotros."
                  : "Con mucho cariño, les pedimos que esta celebración sea solo para adultos."
              }
              value={cfg.message ?? ""}
              onChange={(e) => set("message", e.target.value)}
            />
          </label>
        </div>
      );

    case "location":
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Etiqueta
              <input className={inp()} placeholder="Ej. Recepción" value={cfg.label ?? ""} onChange={(e) => set("label", e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Hora de inicio
              <input type="datetime-local" className={inp()} value={toDateTimeLocalValue(cfg.starts_at)} onChange={(e) => set("starts_at", toIsoOrNull(e.target.value))} />
            </label>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Dirección
            <input className={inp()} placeholder="Calle, Colonia, Ciudad" value={cfg.address ?? ""} onChange={(e) => set("address", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            URL de Google Maps
            <input className={inp()} placeholder="https://maps.google.com/…" value={cfg.maps_url ?? ""} onChange={(e) => set("maps_url", e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={cfg.show_map !== false} onChange={(e) => set("show_map", e.target.checked)} className="rounded" />
            Mostrar mapa embebido
          </label>
        </div>
      );

    case "rsvp":
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título
            <input className={inp()} placeholder="¿Confirmas tu asistencia?" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Subtítulo
            <input className={inp()} placeholder="Tu lugar es importante para nosotros." value={cfg.subtitle ?? ""} onChange={(e) => set("subtitle", e.target.value)} />
          </label>
        </div>
      );

    case "divider":
      return (
        <label className="flex flex-col gap-1 text-sm">
          Estilo
          <select className={inp()} value={cfg.style ?? "ornament"} onChange={(e) => set("style", e.target.value)}>
            <option value="ornament">Ornamento</option>
            <option value="line">Línea</option>
            <option value="dots">Puntos</option>
          </select>
        </label>
      );

    case "dress_code": {
      const colors: string[] = cfg.colors ?? [];
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input className={inp()} placeholder="Código de vestimenta" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Descripción
            <input className={inp()} placeholder="Ej. Formal · Gala · Blanco" value={cfg.description ?? ""} onChange={(e) => set("description", e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Mensaje (opcional)
            <textarea
              className={inp("min-h-20")}
              placeholder={DEFAULT_DRESS_CODE_NOTE}
              value={cfg.note ?? DEFAULT_DRESS_CODE_NOTE}
              onChange={(e) => set("note", e.target.value)}
            />
          </label>
          <div className="space-y-1">
            <p className="text-sm">Colores de paleta</p>
            <div className="flex flex-wrap gap-2 items-center">
              {colors.map((color, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input type="color" value={color}
                    onChange={(e) => set("colors", colors.map((c, idx) => idx === i ? e.target.value : c))}
                    className="w-8 h-8 rounded cursor-pointer border border-zinc-300" />
                  <button type="button" onClick={() => set("colors", colors.filter((_, idx) => idx !== i))}
                    className="text-xs text-zinc-400 hover:text-zinc-700">✕</button>
                </div>
              ))}
              <button type="button" className="rounded-lg border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-600"
                onClick={() => set("colors", [...colors, "#e5d3c0"])}>+ Color</button>
            </div>
          </div>
        </div>
      );
    }

    case "gift_registry": {
      const items: GiftItem[] = cfg.items ?? [];
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input className={inp()} placeholder="Mesa de regalos" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          {items.map((item, i) => (
            <div key={i} className="flex gap-2">
              <input className={inp("flex-1")} placeholder="Nombre (ej. Liverpool)" value={item.name}
                onChange={(e) => set("items", items.map((g, idx) => idx === i ? { ...g, name: e.target.value } : g))} />
              <input className={inp("flex-1")} placeholder="URL" value={item.url}
                onChange={(e) => set("items", items.map((g, idx) => idx === i ? { ...g, url: e.target.value } : g))} />
              <button type="button" onClick={() => set("items", items.filter((_, idx) => idx !== i))}
                className="rounded-lg border border-zinc-300 px-2 text-xs hover:bg-zinc-100 dark:border-zinc-600">✕</button>
            </div>
          ))}
          <button type="button" className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-600"
            onClick={() => set("items", [...items, { name: "", url: "" }])}>
            + Agregar tienda
          </button>
        </div>
      );
    }

    case "gift_envelopes":
      return (
        <div className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input
              className={inp()}
              placeholder="Mesa de regalos"
              value={cfg.title ?? ""}
              onChange={(e) => set("title", e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Mensaje
            <textarea
              className={inp("min-h-24")}
              placeholder={DEFAULT_GIFT_ENVELOPES_MESSAGE}
              value={cfg.message ?? DEFAULT_GIFT_ENVELOPES_MESSAGE}
              onChange={(e) => set("message", e.target.value)}
            />
          </label>
          <p className="text-xs text-zinc-400">
            Ideal para indicar que los regalos se reciben en sobre el día del evento.
          </p>
        </div>
      );

    case "video":
      return (
        <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">
            URL (YouTube o Vimeo)
            <input className={inp()} placeholder="https://youtube.com/watch?v=..." value={cfg.url ?? ""} onChange={(e) => set("url", e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Título (opcional)
              <input className={inp()} placeholder="Nuestro video…" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Proporción
              <select className={inp()} value={cfg.aspect ?? "16:9"} onChange={(e) => set("aspect", e.target.value)}>
                <option value="16:9">16:9 (paisaje)</option>
                <option value="4:3">4:3</option>
                <option value="1:1">1:1 (cuadrado)</option>
              </select>
            </label>
          </div>
        </div>
      );

    case "grid": {
      const children: PageBlock[] = cfg.children ?? [];
      return (
        <div className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input className={inp()} placeholder="Ej. Nuestro equipo" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Columnas
              <select className={inp()} value={String(cfg.columns ?? 2)} onChange={(e) => set("columns", Number(e.target.value))}>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Espaciado
              <select className={inp()} value={cfg.gap ?? "md"} onChange={(e) => set("gap", e.target.value)}>
                <option value="sm">Pequeño</option>
                <option value="md">Mediano</option>
                <option value="lg">Grande</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Alinear filas (align-items)
              <select className={inp()} value={cfg.align ?? "start"} onChange={(e) => set("align", e.target.value)}>
                <option value="start">Inicio</option>
                <option value="center">Centro</option>
                <option value="end">Final</option>
                <option value="stretch">Estirar</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Alinear columnas (justify-items)
              <select className={inp()} value={cfg.justify ?? "start"} onChange={(e) => set("justify", e.target.value)}>
                <option value="start">Inicio</option>
                <option value="center">Centro</option>
                <option value="end">Final</option>
                <option value="between">Estirar</option>
              </select>
            </label>
          </div>
          {depth === 0 ? (
            <MiniBlocksEditor blocks={children} onChange={(b) => set("children", b)} />
          ) : (
            <p className="text-xs text-zinc-400">No se admite anidamiento de contenedores.</p>
          )}
        </div>
      );
    }

    case "flex": {
      const children: PageBlock[] = cfg.children ?? [];
      return (
        <div className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            Título (opcional)
            <input className={inp()} placeholder="Ej. Nuestros padrinos" value={cfg.title ?? ""} onChange={(e) => set("title", e.target.value)} />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Espaciado
              <select className={inp()} value={cfg.gap ?? "md"} onChange={(e) => set("gap", e.target.value)}>
                <option value="sm">Pequeño</option>
                <option value="md">Mediano</option>
                <option value="lg">Grande</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Alinear (align-items)
              <select className={inp()} value={cfg.align ?? "center"} onChange={(e) => set("align", e.target.value)}>
                <option value="start">Inicio</option>
                <option value="center">Centro</option>
                <option value="end">Final</option>
                <option value="stretch">Estirar</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Distribuir (justify-content)
              <select className={inp()} value={cfg.justify ?? "center"} onChange={(e) => set("justify", e.target.value)}>
                <option value="start">Inicio</option>
                <option value="center">Centro</option>
                <option value="end">Final</option>
                <option value="between">Entre</option>
              </select>
            </label>
          </div>
          {depth === 0 ? (
            <MiniBlocksEditor blocks={children} onChange={(b) => set("children", b)} />
          ) : (
            <p className="text-xs text-zinc-400">No se admite anidamiento de contenedores.</p>
          )}
        </div>
      );
    }

    default:
      return null;
  }
}

// ── Sortable block item ──────────────────────────────────────────────────────

function SortableBlockItem({
  block,
  dndId,
  expanded,
  onToggleExpand,
  onToggleEnabled,
  onRemove,
  onUpdateConfig,
  onUpdateAnimation,
}: {
  block: PageBlock;
  dndId: string;
  index: number;
  total: number;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleEnabled: () => void;
  onRemove: () => void;
  onUpdateConfig: (cfg: Record<string, unknown>) => void;
  onUpdateAnimation: (a: BlockAnimation) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: dndId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  const isHero = block.block_type === "hero";
  const label = BLOCK_LABELS[block.block_type];
  const summary =
    block.block_type === "text" && block.config.heading
      ? String(block.config.heading)
      : block.block_type === "quote" && block.config.text
        ? `“${String(block.config.text)}”`
        : typeof block.config.title === "string" && block.config.title
          ? String(block.config.title)
          : BLOCK_HINTS[block.block_type];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`adm-block ${expanded ? "is-open" : ""} ${block.enabled ? "" : "is-hidden"}`}
    >
      <div className="flex items-center gap-1 py-1.5 pl-1 pr-2">
        <button
          type="button"
          className="adm-icon cursor-grab touch-none active:cursor-grabbing"
          title="Arrastrar para reordenar"
          aria-label={`Mover ${label}`}
          {...attributes}
          {...listeners}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
            <circle cx="5" cy="3" r="1.4" />
            <circle cx="11" cy="3" r="1.4" />
            <circle cx="5" cy="8" r="1.4" />
            <circle cx="11" cy="8" r="1.4" />
            <circle cx="5" cy="13" r="1.4" />
            <circle cx="11" cy="13" r="1.4" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          className="flex min-h-11 min-w-0 flex-1 items-baseline gap-3 text-left"
        >
          <span className="adm-serif shrink-0 text-xl leading-none">{label}</span>
          <span className="adm-help truncate">{summary}</span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={block.enabled}
          aria-label={`Mostrar ${label} en la invitación`}
          onClick={onToggleEnabled}
          className="adm-switch"
        >
          <span aria-hidden />
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={expanded ? `Cerrar ${label}` : `Editar ${label}`}
          className="adm-icon"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden className="adm-chevron">
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>

        {!isHero ? (
          <button type="button" onClick={onRemove} aria-label={`Quitar ${label}`} className="adm-icon adm-icon--danger">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        ) : null}
      </div>

      {expanded ? (
        <div className="adm-block-body space-y-4 border-t border-[var(--line)] px-4 pb-5 pt-4">
          <ConfigPanel block={block} onChange={onUpdateConfig} />
          <div className="max-w-xs border-t border-dashed border-[var(--line)] pt-4">
            <AnimationSelect value={block.animation} onChange={onUpdateAnimation} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ── Main editor ──────────────────────────────────────────────────────────────

type Props = {
  blocks: PageBlock[];
  onChange: (blocks: PageBlock[]) => void;
};

export function PageBlocksEditor({ blocks, onChange }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Stable DnD keys per block — must use setState to give SortableContext a new array ref on reorder
  const [dndKeys, setDndKeys] = useState<string[]>(() =>
    blocks.map((b) => b.id ?? crypto.randomUUID()),
  );

  // Si los bloques cambian desde fuera, se ajustan las claves durante el render
  // (patrón de React para estado derivado, sin un efecto que vuelva a renderizar).
  if (dndKeys.length !== blocks.length) {
    setDndKeys(blocks.map((block, i) => dndKeys[i] ?? block.id ?? crypto.randomUUID()));
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function toggleExpand(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const oldIndex = dndKeys.indexOf(active.id as string);
    const newIndex = dndKeys.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;

    setDndKeys(arrayMove(dndKeys, oldIndex, newIndex));
    onChange(
      arrayMove(blocks, oldIndex, newIndex).map((b, i) => ({ ...b, display_order: i })),
    );
  }

  function handleDragCancel() {
    setActiveId(null);
  }

  function remove(index: number) {
    setDndKeys(dndKeys.filter((_, i) => i !== index));
    onChange(blocks.filter((_, i) => i !== index).map((b, i) => ({ ...b, display_order: i })));
  }

  function toggleEnabled(index: number) {
    onChange(blocks.map((b, i) => (i === index ? { ...b, enabled: !b.enabled } : b)));
  }

  function updateConfig(index: number, config: Record<string, unknown>) {
    onChange(blocks.map((b, i) => (i === index ? { ...b, config } : b)));
  }

  function updateAnimation(index: number, animation: BlockAnimation) {
    onChange(blocks.map((b, i) => (i === index ? { ...b, animation } : b)));
  }

  function addBlock(type: BlockType) {
    const newKey = crypto.randomUUID();
    setDndKeys([...dndKeys, newKey]);
    const newBlock: PageBlock = {
      block_type: type,
      config: defaultConfig(type),
      display_order: blocks.length,
      enabled: true,
    };
    const next = [...blocks, newBlock];
    onChange(next);
    setExpanded((prev) => new Set([...prev, newKey]));
    setShowAddMenu(false);
  }

  return (
    <section className="adm-panel space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="adm-serif text-2xl leading-tight">Secciones de la invitación</h2>
          <p className="adm-help mt-1">
            Ábrelas para editarlas. Arrastra los puntos para cambiar el orden; el interruptor las oculta sin borrarlas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddMenu((v) => !v)}
          aria-expanded={showAddMenu}
          aria-controls="add-section-picker"
          className="adm-button"
        >
          {showAddMenu ? "Cerrar" : "Agregar sección"}
        </button>
      </div>

      {showAddMenu ? (
        <div id="add-section-picker" className="space-y-5 border border-[var(--line)] bg-[#fffdf9] p-4">
          {BLOCK_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="adm-help mb-2 font-medium">{group.label}</p>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {group.types.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addBlock(type)}
                    className="adm-choice px-3 py-2.5 text-left"
                  >
                    <span className="adm-serif block text-lg leading-tight">{BLOCK_LABELS[type]}</span>
                    <span className="adm-help block text-[0.82rem]">{BLOCK_HINTS[type]}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {blocks.length === 0 ? (
        <p className="adm-help">Todavía no hay secciones. Empieza por la portada.</p>
      ) : null}

      <DndContext
        id="page-blocks-dnd"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={dndKeys} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {blocks.map((block, index) => {
              const key = dndKeys[index] ?? String(index);
              return (
                <SortableBlockItem
                  key={key}
                  block={block}
                  dndId={key}
                  index={index}
                  total={blocks.length}
                  expanded={expanded.has(key)}
                  onToggleExpand={() => toggleExpand(key)}
                  onToggleEnabled={() => toggleEnabled(index)}
                  onRemove={() => remove(index)}
                  onUpdateConfig={(cfg) => updateConfig(index, cfg)}
                  onUpdateAnimation={(a) => updateAnimation(index, a)}
                />
              );
            })}
          </div>
        </SortableContext>
        <DragOverlay>
          {activeId ? (
            <div className="adm-block adm-serif px-4 py-3 text-xl shadow-lg">
              {BLOCK_LABELS[blocks[dndKeys.indexOf(activeId)]?.block_type ?? "text"]}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
