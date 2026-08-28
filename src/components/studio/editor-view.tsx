import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Blend,
  Crop,
  Download,
  FlipHorizontal,
  FlipVertical,
  LoaderCircle,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  SlidersHorizontal,
  Type,
  Undo2,
  Upload,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { editImages } from "@/lib/ai";
import { FILTERS, mixAdjustments } from "@/lib/filters";
import {
  SAMPLE_PHOTOS,
  downloadCanvas,
  jpegForApi,
  renderSource,
  sourceFromBlob,
  sourceFromUrl,
} from "@/lib/image-engine";
import { useStudio } from "@/lib/studio-store";
import {
  DEFAULT_ADJUSTMENTS,
  FULL_CROP,
  type Adjustments,
  type CropRect,
  type EditorSnapshot,
  type FilterId,
  type SourceImage,
  type TextLayer,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { CanvasStage } from "./canvas-stage";

type Panel = "adjust" | "crop" | "filters" | "text" | "restyle";
type CropAspect = "free" | "1:1" | "4:5" | "3:2" | "16:9";

const CROP_ASPECTS: { id: CropAspect; label: string; value: number | null }[] = [
  { id: "free", label: "Free", value: null },
  { id: "1:1", label: "1:1", value: 1 },
  { id: "4:5", label: "4:5", value: 4 / 5 },
  { id: "3:2", label: "3:2", value: 3 / 2 },
  { id: "16:9", label: "16:9", value: 16 / 9 },
];

const ADJUST_GROUPS: { title: string; keys: (keyof Adjustments)[] }[] = [
  { title: "Light", keys: ["exposure", "contrast", "highlights", "shadows"] },
  { title: "Color", keys: ["temperature", "tint", "saturation", "fade"] },
  { title: "Atmosphere", keys: ["vignette", "grain", "grayscale"] },
];

const LABELS: Record<keyof Adjustments, string> = {
  exposure: "Exposure",
  contrast: "Contrast",
  highlights: "Highlights",
  shadows: "Shadows",
  temperature: "Temperature",
  tint: "Tint",
  saturation: "Saturation",
  fade: "Fade",
  vignette: "Vignette",
  grain: "Grain",
  grayscale: "Mono",
};

function snapshotOf(
  source: SourceImage,
  adjustments: Adjustments,
  filterId: FilterId,
  rotation: 0 | 90 | 180 | 270,
  flipH: boolean,
  flipV: boolean,
  crop: CropRect,
  straighten: number,
  texts: TextLayer[],
): EditorSnapshot {
  return {
    source,
    adjustments: { ...adjustments },
    filterId,
    rotation,
    flipH,
    flipV,
    crop: { ...crop },
    texts: texts.map((t) => ({ ...t })),
    straighten,
  };
}

function cropFromAspect(aspect: number, imageAspect: number): CropRect {
  const target = aspect / imageAspect;
  if (target >= 1) {
    const height = 1 / target;
    return { x: 0, y: (1 - height) / 2, width: 1, height };
  }
  const width = target;
  return { x: (1 - width) / 2, y: 0, width, height: 1 };
}

export function EditorView() {
  const source = useStudio((s) => s.source);
  const setSource = useStudio((s) => s.setSource);
  const archivePhotograph = useStudio((s) => s.archivePhotograph);
  const setMode = useStudio((s) => s.setMode);
  const fileRef = useRef<HTMLInputElement>(null);

  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [filterId, setFilterId] = useState<FilterId>("original");
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [crop, setCrop] = useState<CropRect>(FULL_CROP);
  const [straighten, setStraighten] = useState(0);
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [panel, setPanel] = useState<Panel>("adjust");
  const [cropAspect, setCropAspect] = useState<CropAspect>("free");
  const [comparing, setComparing] = useState(false);
  const [restylePrompt, setRestylePrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const past = useRef<EditorSnapshot[]>([]);
  const future = useRef<EditorSnapshot[]>([]);

  const resetFor = useCallback((next: SourceImage) => {
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setFilterId("original");
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCrop(FULL_CROP);
    setStraighten(0);
    setTexts([]);
    setPanel("adjust");
    past.current = [];
    future.current = [];
    setSource(next);
  }, [setSource]);

  const pushHistory = () => {
    if (!source) return;
    past.current = [
      ...past.current.slice(-14),
      snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts),
    ];
    future.current = [];
  };

  const applySnap = (snap: EditorSnapshot) => {
    setSource(snap.source);
    setAdjustments(snap.adjustments);
    setFilterId(snap.filterId);
    setRotation(snap.rotation);
    setFlipH(snap.flipH);
    setFlipV(snap.flipV);
    setCrop(snap.crop);
    setStraighten(snap.straighten);
    setTexts(snap.texts);
  };

  const undo = () => {
    const prev = past.current.pop();
    if (!prev || !source) return;
    future.current.push(
      snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts),
    );
    applySnap(prev);
  };

  const redo = () => {
    const next = future.current.pop();
    if (!next || !source) return;
    past.current.push(
      snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts),
    );
    applySnap(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (e.key === "\\") setComparing(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === "\\") setComparing(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
    };
    // undo/redo close over latest state each render; rebinding is cheap
  });

  const orientedAspect = useMemo(() => {
    if (!source) return 1;
    const rotated = rotation === 90 || rotation === 270;
    const w = rotated ? source.height : source.width;
    const h = rotated ? source.width : source.height;
    return w / h;
  }, [source, rotation]);

  const openFile = async (file: File) => {
    try {
      const next = await sourceFromBlob(file, "upload");
      resetFor(next);
    } catch {
      toast.error("Could not open that file");
    }
  };

  const openSample = async (src: string) => {
    try {
      const next = await sourceFromUrl(src, "sample");
      resetFor(next);
    } catch {
      toast.error("Could not load the sample");
    }
  };

  const bakeGeometry = async () => {
    if (!source) return;
    setBusy(true);
    try {
      pushHistory();
      const canvas = await renderSource(
        source,
        {
          crop,
          rotation,
          flipH,
          flipV,
          straighten,
          adjustments: DEFAULT_ADJUSTMENTS,
          texts: [],
        },
        false,
      );
      const next: SourceImage = {
        id: crypto.randomUUID(),
        dataUrl: canvas.toDataURL("image/jpeg", 0.92),
        width: canvas.width,
        height: canvas.height,
        origin: source.origin,
        prompt: source.prompt,
      };
      setSource(next);
      setCrop(FULL_CROP);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setStraighten(0);
      setPanel("adjust");
    } finally {
      setBusy(false);
    }
  };

  const exportCurrent = async (kind: "download" | "archive") => {
    if (!source) return;
    setBusy(true);
    try {
      const canvas = await renderSource(
        source,
        {
          crop,
          rotation,
          flipH,
          flipV,
          straighten,
          adjustments: mixAdjustments(filterId, adjustments),
          texts,
        },
        false,
      );
      if (kind === "download") {
        downloadCanvas(canvas, "lumen-edit.jpg", "image/jpeg");
      } else {
        await archivePhotograph({
          dataUrl: canvas.toDataURL("image/jpeg", 0.92),
          width: canvas.width,
          height: canvas.height,
          kind: "edited",
          prompt: source.prompt,
        });
        toast("Saved to archive");
      }
    } catch {
      toast.error("Could not export");
    } finally {
      setBusy(false);
    }
  };

  const restyle = async () => {
    if (!source || !restylePrompt.trim()) return;
    setBusy(true);
    try {
      const look = await renderSource(
        source,
        {
          crop,
          rotation,
          flipH,
          flipV,
          straighten,
          adjustments: mixAdjustments(filterId, adjustments),
          texts: [],
        },
        false,
      );
      const packed = await jpegForApi(look.toDataURL("image/jpeg", 0.86));
      const res = await editImages({
        data: { prompt: restylePrompt.trim(), images: [packed] },
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const edited = res.dataUrls[0];
      if (!edited) {
        toast.error("No image came back");
        return;
      }
      pushHistory();
      const next = await sourceFromUrl(edited, "restyle", restylePrompt.trim());
      setSource(next);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setFilterId("original");
      setCrop(FULL_CROP);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setStraighten(0);
      setTexts([]);
      toast("Restyle applied");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Restyle failed");
    } finally {
      setBusy(false);
    }
  };

  const rotate = (dir: 90 | -90) => {
    pushHistory();
    setRotation((r) => ((r + dir + 360) % 360) as 0 | 90 | 180 | 270);
    setCrop(FULL_CROP);
  };

  if (!source) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">
            Darkroom
          </p>
          <h1 className="mt-3 font-display text-4xl italic tracking-tight">
            Finish a photograph.
          </h1>
          <p className="mt-2 max-w-prose text-muted">
            Open a file, paste from the clipboard, or start from a sample. Grade light,
            crop, and restyle.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" />
            Open file
          </Button>
          <Button variant="secondary" onClick={() => setMode("generate")}>
            Generate one
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void openFile(file);
            e.target.value = "";
          }}
        />
        <div>
          <p className="mb-3 text-xs font-medium tracking-wide text-subtle uppercase">
            Samples
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SAMPLE_PHOTOS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => void openSample(sample.src)}
                className="group overflow-hidden rounded-lg bg-surface text-left shadow-[var(--shadow-border)]"
              >
                <img
                  src={sample.src}
                  alt={sample.title}
                  className="aspect-[4/5] w-full object-cover transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] group-hover:scale-[1.03]"
                />
                <span className="block px-3 py-2">
                  <span className="block text-sm text-fg">{sample.title}</span>
                  <span className="block text-xs text-muted">{sample.caption}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const tools: { id: Panel; label: string; icon: typeof Crop }[] = [
    { id: "adjust", label: "Adjust", icon: SlidersHorizontal },
    { id: "filters", label: "Filters", icon: Blend },
    { id: "crop", label: "Crop", icon: Crop },
    { id: "text", label: "Text", icon: Type },
    { id: "restyle", label: "Restyle", icon: WandSparkles },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void openFile(file);
          e.target.value = "";
        }}
      />
      <div className="flex min-h-[52vh] min-w-0 flex-1 flex-col lg:min-h-0">
        <div className="flex items-center gap-1 overflow-x-auto border-b border-border px-2 py-2">
          <Button variant="ghost" size="icon-sm" onClick={undo} aria-label="Undo">
            <Undo2 className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={redo} aria-label="Redo">
            <Redo2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onPointerDown={() => setComparing(true)}
            onPointerUp={() => setComparing(false)}
            onPointerLeave={() => setComparing(false)}
          >
            Compare
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
              Replace
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void exportCurrent("archive")}
              disabled={busy}
            >
              <Save className="size-4" />
              Save
            </Button>
            <Button size="sm" onClick={() => void exportCurrent("download")} disabled={busy}>
              <Download className="size-4" />
              Export
            </Button>
          </div>
        </div>
        <CanvasStage
          source={source}
          adjustments={adjustments}
          filterId={filterId}
          rotation={rotation}
          flipH={flipH}
          flipV={flipV}
          crop={crop}
          straighten={straighten}
          texts={texts}
          comparing={comparing}
          cropMode={panel === "crop"}
          cropAspect={CROP_ASPECTS.find((a) => a.id === cropAspect)?.value ?? null}
          onCropChange={setCrop}
        />
      </div>

      <aside className="flex w-full flex-col border-t border-border bg-bg-raised lg:w-80 lg:border-t-0 lg:border-l">
        <div className="flex gap-1 overflow-x-auto p-2">
          {tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => setPanel(tool.id)}
              className={cn(
                "flex h-11 min-w-11 flex-1 flex-col items-center justify-center rounded-md px-2 text-[10px] font-medium tracking-wide uppercase",
                panel === tool.id
                  ? "bg-accent text-accent-fg"
                  : "text-muted hover:bg-surface hover:text-fg",
              )}
            >
              <tool.icon className="size-4" />
              {tool.label}
            </button>
          ))}
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4">
          {panel === "adjust" && (
            <div className="flex flex-col gap-6">
              {ADJUST_GROUPS.map((group) => (
                <section key={group.title}>
                  <h2 className="mb-3 text-xs font-medium tracking-wide text-subtle uppercase">
                    {group.title}
                  </h2>
                  <div className="flex flex-col gap-3">
                    {group.keys.map((key) => (
                      <div key={key} className="block">
                        <div className="flex items-center justify-between text-sm">
                          <button
                            type="button"
                            className="text-fg"
                            onDoubleClick={() => {
                              pushHistory();
                              setAdjustments((a) => ({ ...a, [key]: 0 }));
                            }}
                          >
                            {LABELS[key]}
                          </button>
                          <span className="tabular-nums text-muted">{adjustments[key]}</span>
                        </div>
                        <Slider
                          min={-100}
                          max={100}
                          value={adjustments[key]}
                          onValueChange={(v) =>
                            setAdjustments((a) => ({ ...a, [key]: v }))
                          }
                          aria-label={LABELS[key]}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              <Button
                variant="ghost"
                onClick={() => {
                  pushHistory();
                  setAdjustments(DEFAULT_ADJUSTMENTS);
                }}
              >
                Reset adjustments
              </Button>
            </div>
          )}

          {panel === "filters" && (
            <div className="grid grid-cols-3 gap-2">
              {FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => {
                    pushHistory();
                    setFilterId(filter.id);
                  }}
                  className={cn(
                    "overflow-hidden rounded-md text-left shadow-[var(--shadow-border)]",
                    filterId === filter.id && "ring-2 ring-ring",
                  )}
                >
                  <img
                    src={source.dataUrl}
                    alt=""
                    className="aspect-[4/5] w-full object-cover"
                    style={{
                      filter: cssPreview(mixAdjustments(filter.id, DEFAULT_ADJUSTMENTS)),
                    }}
                  />
                  <span className="block px-2 py-1.5 text-xs text-muted">{filter.name}</span>
                </button>
              ))}
            </div>
          )}

          {panel === "crop" && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                {CROP_ASPECTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCropAspect(item.id);
                      if (item.value) {
                        pushHistory();
                        setCrop(cropFromAspect(item.value, orientedAspect));
                      }
                    }}
                    className={cn(
                      "h-11 rounded-md px-3 text-sm",
                      cropAspect === item.id
                        ? "bg-accent text-accent-fg"
                        : "bg-surface text-muted shadow-[var(--shadow-border)]",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="icon" onClick={() => rotate(-90)} aria-label="Rotate left">
                  <RotateCcw className="size-4" />
                </Button>
                <Button variant="secondary" size="icon" onClick={() => rotate(90)} aria-label="Rotate right">
                  <RotateCw className="size-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => {
                    pushHistory();
                    setFlipH((v) => !v);
                  }}
                  aria-label="Flip horizontal"
                >
                  <FlipHorizontal className="size-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => {
                    pushHistory();
                    setFlipV((v) => !v);
                  }}
                  aria-label="Flip vertical"
                >
                  <FlipVertical className="size-4" />
                </Button>
              </div>
              <label className="block">
                <span className="mb-0 flex items-center justify-between text-sm">
                  <span>Straighten</span>
                  <span className="tabular-nums text-muted">{straighten}°</span>
                </span>
                <Slider
                  min={-45}
                  max={45}
                  value={straighten}
                  onValueChange={setStraighten}
                />
              </label>
              <Button onClick={() => void bakeGeometry()} disabled={busy}>
                Apply crop
              </Button>
            </div>
          )}

          {panel === "text" && (
            <div className="flex flex-col gap-4">
              <Button
                variant="secondary"
                onClick={() => {
                  pushHistory();
                  setTexts((current) => [
                    ...current,
                    {
                      id: crypto.randomUUID(),
                      text: "Lumen",
                      x: 0.5,
                      y: 0.88,
                      size: 0.07,
                      color: "paper",
                    },
                  ]);
                }}
              >
                Add caption
              </Button>
              {texts.map((layer) => (
                <div key={layer.id} className="rounded-lg bg-surface p-3 shadow-[var(--shadow-border)]">
                  <Input
                    value={layer.text}
                    onChange={(e) =>
                      setTexts((all) =>
                        all.map((t) => (t.id === layer.id ? { ...t, text: e.target.value } : t)),
                      )
                    }
                  />
                  <div className="mt-3 flex gap-2">
                    {(["paper", "ink", "dim"] as const).map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() =>
                          setTexts((all) =>
                            all.map((t) => (t.id === layer.id ? { ...t, color } : t)),
                          )
                        }
                        className={cn(
                          "h-9 flex-1 rounded-md text-xs capitalize",
                          layer.color === color
                            ? "bg-accent text-accent-fg"
                            : "bg-bg text-muted shadow-[var(--shadow-border)]",
                        )}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                  <label className="mt-2 block">
                    <span className="text-xs text-muted">Size</span>
                    <Slider
                      min={4}
                      max={18}
                      value={Math.round(layer.size * 100)}
                      onValueChange={(v) =>
                        setTexts((all) =>
                          all.map((t) => (t.id === layer.id ? { ...t, size: v / 100 } : t)),
                        )
                      }
                    />
                  </label>
                  <Button
                    variant="danger"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      pushHistory();
                      setTexts((all) => all.filter((t) => t.id !== layer.id));
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}

          {panel === "restyle" && (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted">
                Describe a change. Lumen keeps the photograph and reinterprets it.
              </p>
              <Textarea
                value={restylePrompt}
                onChange={(e) => setRestylePrompt(e.target.value)}
                placeholder="Grade it like faded 1970s film, keep the subject"
                className="min-h-28"
              />
              <div className="flex flex-wrap gap-2">
                {[
                  "Black and white documentary print",
                  "Cinematic teal shadows, warm skin",
                  "Soft porcelain light, lifted blacks",
                  "Turn the background into fog",
                ].map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => setRestylePrompt(hint)}
                    className="rounded-full bg-surface px-3 py-2 text-xs text-muted shadow-[var(--shadow-border)] hover:text-fg"
                  >
                    {hint}
                  </button>
                ))}
              </div>
              <Button onClick={() => void restyle()} disabled={busy || !restylePrompt.trim()}>
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
                Restyle
              </Button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function cssPreview(adj: Adjustments): string {
  const brightness = 1 + adj.exposure / 100 + adj.fade / 400;
  const contrast = 1 + adj.contrast / 100 - adj.fade / 220;
  const saturate = 1 + adj.saturation / 100;
  return `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) grayscale(${adj.grayscale / 100}) sepia(${Math.max(0, adj.temperature) / 280}) hue-rotate(${adj.tint * 0.35}deg)`;
}
