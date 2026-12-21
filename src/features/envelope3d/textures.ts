import * as THREE from "three";

/**
 * Texturas del sobre generadas en un <canvas>: no se descarga ningún archivo.
 * Cada función devuelve una CanvasTexture lista para un material de three.js.
 */

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

/** Fibras y grano del papel, en escala de grises (para bumpMap / roughnessMap). */
export function makePaperGrain(size = 512) {
  const [c, ctx] = canvas(size, size);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 38;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // Fibras largas y suaves
  ctx.globalAlpha = 0.06;
  for (let i = 0; i < 900; i++) {
    ctx.strokeStyle = Math.random() > 0.5 ? "#fff" : "#000";
    ctx.lineWidth = Math.random() * 1.2;
    ctx.beginPath();
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = Math.random() * Math.PI;
    const l = 6 + Math.random() * 22;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/** Cara trasera del sobre: color del papel con los dobleces de las solapas laterales e inferior. */
function drawEnvelopeBody(c: HTMLCanvasElement, color: string) {
  const w = c.width;
  const h = c.height;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);

  // Solapas laterales e inferior: triángulos con sombra muy suave en sus bordes.
  const cx = w / 2;
  const cy = h * 0.56;
  const shade = (pts: [number, number][], alpha: number) => {
    ctx.save();
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fill();
    ctx.restore();
  };
  shade([[0, 0], [cx * 0.98, cy], [0, h]], 0.035);
  shade([[w, 0], [cx * 1.02, cy], [w, h]], 0.05);
  shade([[0, h], [cx, cy * 0.92], [w, h]], 0.02);

  // Líneas de doblez
  ctx.strokeStyle = "rgba(0,0,0,0.10)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(cx, cy * 0.92);
  ctx.lineTo(w, h);
  ctx.moveTo(0, 0);
  ctx.lineTo(cx * 0.98, cy);
  ctx.moveTo(w, 0);
  ctx.lineTo(cx * 1.02, cy);
  ctx.stroke();

  // Luz de los dobleces
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h - 3);
  ctx.lineTo(cx, cy * 0.92 - 3);
  ctx.lineTo(w, h - 3);
  ctx.stroke();
}

/** Forro interior de la solapa: el color del sobre con un patrón dorado fino. */
export function makeLiner(color: string, accent: string, size = 512) {
  const [c, ctx] = canvas(size, size);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let x = -size; x < size * 2; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + size, size);
    ctx.moveTo(x + size, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

type CardText = { names: string; date: string; fontFamily: string; headline?: string };

/** Tarjeta de la invitación con los nombres y la fecha que escribió el visitante. */
export function drawCard(target: HTMLCanvasElement, { names, date, fontFamily, headline = "Nos casamos" }: CardText) {
  const w = target.width;
  const h = target.height;
  const ctx = target.getContext("2d")!;
  ctx.fillStyle = "#fbf8f3";
  ctx.fillRect(0, 0, w, h);

  // Marco fino
  ctx.strokeStyle = "rgba(43,35,32,0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(w * 0.05, h * 0.07, w * 0.9, h * 0.86);

  ctx.fillStyle = "#2b2320";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = `500 ${Math.round(h * 0.06)}px ${fontFamily}`;
  ctx.globalAlpha = 0.6;
  ctx.fillText(headline, w / 2, h * 0.24);
  ctx.globalAlpha = 1;

  // Nombres: se reduce la letra hasta que quepan en una o dos líneas.
  const parts = names.includes("&") ? names.split(/\s*&\s*/) : [names];
  const lines = parts.length === 2 && names.length > 16 ? [`${parts[0]} &`, parts[1]!] : [names];
  let size = Math.round(h * (lines.length === 2 ? 0.15 : 0.18));
  ctx.font = `500 ${size}px ${fontFamily}`;
  while (Math.max(...lines.map((l) => ctx.measureText(l).width)) > w * 0.82 && size > 20) {
    size -= 4;
    ctx.font = `500 ${size}px ${fontFamily}`;
  }
  const mid = h * 0.5;
  lines.forEach((line, i) => {
    const offset = (i - (lines.length - 1) / 2) * size * 1.05;
    ctx.fillText(line, w / 2, mid + offset);
  });

  ctx.font = `500 ${Math.round(h * 0.065)}px ${fontFamily}`;
  ctx.globalAlpha = 0.75;
  ctx.fillText(date, w / 2, h * 0.79);
  ctx.globalAlpha = 1;
}

/** Relieve del sello (bumpMap): anillo, borde irregular de cera e iniciales. */
export function drawSealBump(target: HTMLCanvasElement, initials: string, fontFamily: string) {
  const s = target.width;
  const ctx = target.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, s, s);
  const cx = s / 2;

  // Cera: borde levemente irregular
  ctx.fillStyle = "#b0b0b0";
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 48) {
    const r = s * (0.47 + Math.sin(a * 7) * 0.008 + Math.cos(a * 13) * 0.006);
    const x = cx + Math.cos(a) * r;
    const y = cx + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.fill();

  // Hundido del sello y anillo
  ctx.fillStyle = "#707070";
  ctx.beginPath();
  ctx.arc(cx, cx, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c8c8c8";
  ctx.lineWidth = s * 0.018;
  ctx.beginPath();
  ctx.arc(cx, cx, s * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  // Iniciales en relieve
  ctx.fillStyle = "#d8d8d8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = s * 0.2;
  ctx.font = `600 ${size}px ${fontFamily}`;
  while (ctx.measureText(initials).width > s * 0.46 && size > 10) {
    size -= 2;
    ctx.font = `600 ${size}px ${fontFamily}`;
  }
  ctx.fillText(initials, cx, cx + size * 0.04);
}

/**
 * Todas las texturas del sobre en un objeto. `paint` cambia el color del papel, `write`
 * redibuja la tarjeta y el sello con los datos del visitante y `dispose` libera la GPU.
 */
export function createEnvelopeTextures() {
  const grain = makePaperGrain();
  const [bodyCanvas] = canvas(1536, 1024);
  const body = new THREE.CanvasTexture(bodyCanvas);
  body.colorSpace = THREE.SRGBColorSpace;
  body.anisotropy = 4;
  const liner = makeLiner("#e3d5bd", "#9a7640");

  const [cardCanvas] = canvas(1600, 982);
  const cardTex = new THREE.CanvasTexture(cardCanvas);
  cardTex.colorSpace = THREE.SRGBColorSpace;
  cardTex.anisotropy = 8;

  const [sealCanvas] = canvas(512, 512);
  const sealTex = new THREE.CanvasTexture(sealCanvas);

  return {
    grain,
    body,
    liner,
    cardTex,
    sealTex,
    /** Pinta el papel del sobre con el color elegido. */
    paint(color: string) {
      drawEnvelopeBody(bodyCanvas, color);
      body.needsUpdate = true;
    },
    write({ names, date, initials, fontFamily, headline }: CardText & { initials: string }) {
      drawCard(cardCanvas, { names, date, fontFamily, headline });
      cardTex.needsUpdate = true;
      drawSealBump(sealCanvas, initials, fontFamily);
      sealTex.needsUpdate = true;
    },
    dispose() {
      [grain, body, liner, cardTex, sealTex].forEach((t) => t.dispose());
    },
  };
}
