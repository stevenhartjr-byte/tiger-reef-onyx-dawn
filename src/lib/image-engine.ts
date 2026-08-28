import type { Adjustments, CropRect, SourceImage, TextLayer } from "./types";
import { clamp } from "./filters";

const MAX_EDIT_EDGE = 2400;
const MAX_PREVIEW_EDGE = 1400;
const MAX_EXPORT_EDGE = 2400;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image"));
    img.src = src;
  });
}

export async function sourceFromBlob(
  blob: Blob,
  origin: SourceImage["origin"] = "upload",
  prompt?: string,
): Promise<SourceImage> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_EDIT_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  return {
    id: crypto.randomUUID(),
    dataUrl,
    width,
    height,
    origin,
    prompt,
  };
}

export async function sourceFromUrl(
  url: string,
  origin: SourceImage["origin"],
  prompt?: string,
): Promise<SourceImage> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load the photograph");
  const blob = await res.blob();
  return sourceFromBlob(blob, origin, prompt);
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, body] = dataUrl.split(",");
  const mime = header.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
  const binary = atob(body ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function makeThumb(dataUrl: string, edge = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, edge / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas is unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => reject(new Error("Could not make a thumbnail"));
    img.src = dataUrl;
  });
}

export function cssFilter(adj: Adjustments): string {
  const brightness =
    1 + adj.exposure / 100 + adj.shadows / 280 - adj.highlights / 320 + adj.fade / 400;
  const contrast = 1 + adj.contrast / 100 - adj.fade / 220 + adj.highlights / 500;
  const saturate = 1 + adj.saturation / 100;
  const grayscale = clamp(adj.grayscale, 0, 100) / 100;
  const sepia = Math.max(0, adj.temperature) / 280;
  const hue = adj.tint * 0.35;
  return [
    `brightness(${brightness})`,
    `contrast(${contrast})`,
    `saturate(${saturate})`,
    `grayscale(${grayscale})`,
    `sepia(${sepia})`,
    `hue-rotate(${hue}deg)`,
  ].join(" ");
}

function orientedSize(
  width: number,
  height: number,
  rotation: 0 | 90 | 180 | 270,
): { width: number; height: number } {
  if (rotation === 90 || rotation === 270) return { width: height, height: width };
  return { width, height };
}

function noiseTile(size = 128): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = 110 + Math.random() * 80;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

let grainTile: HTMLCanvasElement | null = null;
function getGrainTile() {
  if (!grainTile) grainTile = noiseTile();
  return grainTile;
}

export type RenderInput = {
  image: HTMLImageElement;
  crop: CropRect;
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  straighten: number;
  adjustments: Adjustments;
  texts: TextLayer[];
};

function bakeOrientation(
  image: HTMLImageElement,
  rotation: 0 | 90 | 180 | 270,
  flipH: boolean,
  flipV: boolean,
): HTMLCanvasElement {
  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const size = orientedSize(srcW, srcH, rotation);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.translate(size.width / 2, size.height / 2);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(image, -srcW / 2, -srcH / 2);
  return canvas;
}

function coverScale(width: number, height: number, angle: number): number {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  return Math.max((width * c + height * s) / width, (width * s + height * c) / height);
}

export function renderPhotograph(input: RenderInput, maxEdge: number): HTMLCanvasElement {
  const { image, crop, rotation, flipH, flipV, straighten, adjustments, texts } = input;
  const oriented = bakeOrientation(image, rotation, flipH, flipV);

  const cx = crop.x * oriented.width;
  const cy = crop.y * oriented.height;
  const cw = Math.max(1, crop.width * oriented.width);
  const ch = Math.max(1, crop.height * oriented.height);

  const scale = Math.min(1, maxEdge / Math.max(cw, ch));
  const outW = Math.max(1, Math.round(cw * scale));
  const outH = Math.max(1, Math.round(ch * scale));
  const angle = (straighten * Math.PI) / 180;
  const cover = coverScale(outW, outH, angle);

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate(angle);
  ctx.filter = cssFilter(adjustments);
  ctx.drawImage(
    oriented,
    cx,
    cy,
    cw,
    ch,
    -(outW * cover) / 2,
    -(outH * cover) / 2,
    outW * cover,
    outH * cover,
  );
  ctx.restore();

  if (adjustments.temperature !== 0) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    const t = Math.abs(adjustments.temperature) / 220;
    ctx.fillStyle =
      adjustments.temperature > 0
        ? `rgba(232, 176, 110, ${t})`
        : `rgba(110, 150, 210, ${t})`;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  if (adjustments.fade > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(245, 243, 236, ${adjustments.fade / 280})`;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  if (adjustments.vignette > 0) {
    const vx = outW / 2;
    const vy = outH / 2;
    const r = Math.hypot(vx, vy);
    const g = ctx.createRadialGradient(vx, vy, r * 0.28, vx, vy, r);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${adjustments.vignette / 115})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, outW, outH);
  }

  if (adjustments.grain > 0) {
    ctx.save();
    ctx.globalAlpha = adjustments.grain / 220;
    ctx.globalCompositeOperation = "overlay";
    const tile = getGrainTile();
    const pattern = ctx.createPattern(tile, "repeat");
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.restore();
  }

  if (texts.length > 0) {
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    for (const layer of texts) {
      if (!layer.text.trim()) continue;
      const px = Math.max(12, layer.size * Math.min(outW, outH));
      ctx.font = `500 ${px}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle =
        layer.color === "ink"
          ? "#0c0c0d"
          : layer.color === "dim"
            ? "rgba(244,243,239,0.55)"
            : "#f4f3ef";
      ctx.shadowColor = layer.color === "ink" ? "transparent" : "rgba(0,0,0,0.35)";
      ctx.shadowBlur = layer.color === "ink" ? 0 : 8;
      ctx.fillText(layer.text, layer.x * outW, layer.y * outH);
    }
    ctx.restore();
  }

  return canvas;
}

export async function renderSource(
  source: SourceImage,
  opts: Omit<RenderInput, "image">,
  preview: boolean,
): Promise<HTMLCanvasElement> {
  const image = await loadImage(source.dataUrl);
  return renderPhotograph({ ...opts, image }, preview ? MAX_PREVIEW_EDGE : MAX_EXPORT_EDGE);
}

export function downloadCanvas(
  canvas: HTMLCanvasElement,
  name: string,
  type: "image/jpeg" | "image/png",
) {
  const url = canvas.toDataURL(type, type === "image/jpeg" ? 0.94 : undefined);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}

export async function jpegForApi(
  sourceDataUrl: string,
  maxEdge = 1280,
  quality = 0.82,
): Promise<string> {
  const image = await loadImage(sourceDataUrl);
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export const SAMPLE_PHOTOS = [
  {
    id: "still-life",
    title: "Still life",
    src: "/samples/still-life.jpg",
    caption: "Peaches, north light",
  },
  {
    id: "portrait",
    title: "Portrait",
    src: "/samples/portrait.jpg",
    caption: "Window, late day",
  },
  {
    id: "architecture",
    title: "Architecture",
    src: "/samples/architecture.jpg",
    caption: "Sun and concrete",
  },
  {
    id: "coast",
    title: "Coast",
    src: "/samples/coast.jpg",
    caption: "Blue hour sea",
  },
] as const;
