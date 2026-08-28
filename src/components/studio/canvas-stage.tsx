import { useEffect, useRef, useState } from "react";
import { DEFAULT_ADJUSTMENTS, FULL_CROP, type Adjustments, type CropRect, type FilterId, type SourceImage, type TextLayer } from "@/lib/types";
import { mixAdjustments } from "@/lib/filters";
import { renderSource } from "@/lib/image-engine";
import { CropOverlay } from "./crop-overlay";

type Props = {
  source: SourceImage;
  adjustments: Adjustments;
  filterId: FilterId;
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
  straighten: number;
  texts: TextLayer[];
  comparing: boolean;
  cropMode: boolean;
  cropAspect: number | null;
  onCropChange: (crop: CropRect) => void;
};

export function CanvasStage({
  source,
  adjustments,
  filterId,
  rotation,
  flipH,
  flipV,
  crop,
  straighten,
  texts,
  comparing,
  cropMode,
  cropAspect,
  onCropChange,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const mixed = comparing
        ? DEFAULT_ADJUSTMENTS
        : mixAdjustments(filterId, adjustments);
      const rendered = await renderSource(
        source,
        {
          crop: cropMode ? FULL_CROP : crop,
          rotation,
          flipH,
          flipV,
          straighten: cropMode ? 0 : straighten,
          adjustments: mixed,
          texts: comparing || cropMode ? [] : texts,
        },
        true,
      );
      if (cancelled) return;
      const target = canvasRef.current;
      const wrap = wrapRef.current;
      if (!target || !wrap) return;
      const maxW = Math.max(1, wrap.clientWidth);
      const maxH = Math.max(1, wrap.clientHeight);
      const fit = Math.min(maxW / rendered.width, maxH / rendered.height, 1);
      const dw = Math.max(1, Math.round(rendered.width * fit));
      const dh = Math.max(1, Math.round(rendered.height * fit));
      target.width = rendered.width;
      target.height = rendered.height;
      target.style.width = `${dw}px`;
      target.style.height = `${dh}px`;
      const ctx = target.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(rendered, 0, 0);
      }
      setBox({ w: dw, h: dh });
    };
    const id = requestAnimationFrame(() => {
      void run();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [
    source,
    adjustments,
    filterId,
    rotation,
    flipH,
    flipV,
    crop,
    straighten,
    texts,
    comparing,
    cropMode,
  ]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(() => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.width) return;
      const fit = Math.min(
        wrap.clientWidth / canvas.width,
        wrap.clientHeight / canvas.height,
        1,
      );
      const dw = Math.max(1, Math.round(canvas.width * fit));
      const dh = Math.max(1, Math.round(canvas.height * fit));
      canvas.style.width = `${dw}px`;
      canvas.style.height = `${dh}px`;
      setBox({ w: dw, h: dh });
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="checkerboard relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
      <div
        className="relative overflow-hidden"
        style={{ width: box.w || undefined, height: box.h || undefined }}
      >
        <canvas ref={canvasRef} className="block max-h-full max-w-full" />
        {cropMode && box.w > 0 && (
          <CropOverlay
            crop={crop}
            onChange={onCropChange}
            visualAspect={cropAspect}
            width={box.w}
            height={box.h}
          />
        )}
      </div>
    </div>
  );
}
