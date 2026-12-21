"use client";

/** Lado más largo de la foto guardada. Suficiente para imprimir 15 × 20 cm. */
const MAX_EDGE = 2560;
const QUALITY = 0.88;

export type Captured = { original: Blob; filtered: Blob | null; width: number; height: number };

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo crear la imagen"))), "image/jpeg", QUALITY),
  );
}

let grainTile: HTMLCanvasElement | null = null;
/** Textura de grano reutilizable (ruido gris). */
function getGrain(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

/**
 * Tono de película sobre lo que ya está dibujado: cálido, negros un poco lavados,
 * viñeta y grano. Solo usa modos de fusión del canvas, que Safari sí soporta
 * (ctx.filter no está en todos los Safari).
 */
export function applyFilm(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255, 168, 92, 0.42)";
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = "rgba(38, 26, 18, 0.22)";
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "multiply";
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(40,24,14,0.45)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = 0.14;
  const pattern = ctx.createPattern(getGrain(), "repeat");
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/** Dibuja una fuente (cuadro del video o foto) en un canvas del tamaño final. */
function draw(source: CanvasImageSource, sw: number, sh: number, mirror: boolean) {
  const scale = Math.min(1, MAX_EDGE / Math.max(sw, sh));
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return { canvas, ctx, w, h };
}

async function finish(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, w: number, h: number, film: boolean): Promise<Captured> {
  const original = await toBlob(canvas);
  let filtered: Blob | null = null;
  if (film) {
    applyFilm(ctx, w, h);
    filtered = await toBlob(canvas);
  }
  return { original, filtered, width: w, height: h };
}

/** Toma el cuadro actual del video. La cámara frontal se guarda como espejo, igual que se ve. */
export function captureFromVideo(video: HTMLVideoElement, opts: { mirror: boolean; film: boolean }): Promise<Captured> {
  const { canvas, ctx, w, h } = draw(video, video.videoWidth, video.videoHeight, opts.mirror);
  return finish(canvas, ctx, w, h, opts.film);
}

/** Para la cámara nativa del sistema (cuando la página no puede abrir la cámara). */
export async function captureFromFile(file: File, opts: { film: boolean }): Promise<Captured> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { canvas, ctx, w, h } = draw(bitmap, bitmap.width, bitmap.height, false);
  bitmap.close();
  return finish(canvas, ctx, w, h, opts.film);
}

let audio: AudioContext | null = null;
/** Sonido de obturador corto, generado (sin archivo). Respeta el modo silencio en iOS 17+. */
export function playShutter() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "ambient";
    audio ??= new AudioContext();
    void audio.resume();
    const len = Math.floor(audio.sampleRate * 0.07);
    const buffer = audio.createBuffer(1, len, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // Dos chasquidos: espejo que sube y cortinilla que cierra.
      const env = Math.exp(-t * 18) + (t > 0.55 ? Math.exp(-(t - 0.55) * 30) * 0.7 : 0);
      data[i] = (Math.random() * 2 - 1) * env * 0.5;
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 900;
    src.connect(filter).connect(audio.destination);
    src.start();
  } catch {
    // Sin sonido no pasa nada.
  }
}
