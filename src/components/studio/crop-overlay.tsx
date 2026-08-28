import { useRef, type CSSProperties, type PointerEvent } from "react";
import type { CropRect } from "@/lib/types";
import { clamp } from "@/lib/filters";

type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw" | "move";

type Props = {
  crop: CropRect;
  onChange: (crop: CropRect) => void;
  visualAspect: number | null;
  width: number;
  height: number;
};

function applyAspect(
  next: CropRect,
  visualAspect: number | null,
  imageAspect: number,
): CropRect {
  if (!visualAspect) {
    const width = clamp(next.width, 0.08, 1);
    const height = clamp(next.height, 0.08, 1);
    return {
      x: clamp(next.x, 0, 1 - width),
      y: clamp(next.y, 0, 1 - height),
      width,
      height,
    };
  }
  const ratio = visualAspect / imageAspect;
  let width = clamp(next.width, 0.08, 1);
  let height = width / ratio;
  if (height > 1) {
    height = 1;
    width = height * ratio;
  }
  width = clamp(width, 0.08, 1);
  height = clamp(height, 0.08, 1);
  return {
    x: clamp(next.x, 0, 1 - width),
    y: clamp(next.y, 0, 1 - height),
    width,
    height,
  };
}

export function CropOverlay({ crop, onChange, visualAspect, width, height }: Props) {
  const origin = useRef<{ x: number; y: number; crop: CropRect; handle: Handle } | null>(
    null,
  );
  const imageAspect = width / Math.max(1, height);

  const start = (handle: Handle, e: PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    origin.current = { x: e.clientX, y: e.clientY, crop, handle };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const o = origin.current;
    if (!o) return;
    const dx = (e.clientX - o.x) / width;
    const dy = (e.clientY - o.y) / height;
    const next = { ...o.crop };
    const h = o.handle;
    if (h === "move") {
      next.x += dx;
      next.y += dy;
    }
    if (h.includes("e")) next.width += dx;
    if (h.includes("s")) next.height += dy;
    if (h.includes("w")) {
      next.x += dx;
      next.width -= dx;
    }
    if (h.includes("n")) {
      next.y += dy;
      next.height -= dy;
    }
    onChange(applyAspect(next, visualAspect, imageAspect));
  };

  const end = () => {
    origin.current = null;
  };

  const left = crop.x * width;
  const top = crop.y * height;
  const w = crop.width * width;
  const h = crop.height * height;

  const handles: { id: Handle; style: CSSProperties }[] = [
    { id: "nw", style: { left: left - 22, top: top - 22, cursor: "nwse-resize" } },
    { id: "ne", style: { left: left + w - 22, top: top - 22, cursor: "nesw-resize" } },
    { id: "sw", style: { left: left - 22, top: top + h - 22, cursor: "nesw-resize" } },
    { id: "se", style: { left: left + w - 22, top: top + h - 22, cursor: "nwse-resize" } },
    { id: "n", style: { left: left + w / 2 - 22, top: top - 22, cursor: "ns-resize" } },
    { id: "s", style: { left: left + w / 2 - 22, top: top + h - 22, cursor: "ns-resize" } },
    { id: "w", style: { left: left - 22, top: top + h / 2 - 22, cursor: "ew-resize" } },
    { id: "e", style: { left: left + w - 22, top: top + h / 2 - 22, cursor: "ew-resize" } },
  ];

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className="absolute cursor-move"
        style={{
          left,
          top,
          width: w,
          height: h,
          boxShadow: "0 0 0 9999px var(--color-overlay)",
        }}
        onPointerDown={(e) => start("move", e)}
      >
        <div className="pointer-events-none absolute inset-0 border border-accent" />
        <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-accent/30" />
        <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-accent/30" />
        <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-accent/30" />
        <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-accent/30" />
      </div>
      {handles.map((handle) => (
        <button
          key={handle.id}
          type="button"
          aria-label={`Crop ${handle.id}`}
          className="absolute grid size-11 place-items-center"
          style={handle.style}
          onPointerDown={(e) => start(handle.id, e)}
        >
          <span className="block size-3.5 rounded-xs bg-accent" />
        </button>
      ))}
    </div>
  );
}
