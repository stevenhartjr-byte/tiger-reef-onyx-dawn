import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, WandSparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { editImages, generateImages, getAiStatus } from "@/lib/ai";
import { dataUrlToBlob, jpegForApi, loadImage, sourceFromBlob } from "@/lib/image-engine";
import { useStudio } from "@/lib/studio-store";
import { cn } from "@/lib/utils";
import type { AspectRatio, ImagineResult } from "@/lib/types";

const ASPECTS: { id: AspectRatio; label: string; w: number; h: number }[] = [
  { id: "auto", label: "Auto", w: 3, h: 2 },
  { id: "1:1", label: "Square", w: 1, h: 1 },
  { id: "4:5", label: "Portrait", w: 4, h: 5 },
  { id: "3:2", label: "Photo", w: 3, h: 2 },
  { id: "16:9", label: "Wide", w: 16, h: 9 },
  { id: "9:16", label: "Story", w: 9, h: 16 },
  { id: "4:3", label: "Classic", w: 4, h: 3 },
];

const STYLES = [
  { id: "open", label: "Open", suffix: "" },
  { id: "photo", label: "Photo", suffix: "photographed, natural light, realistic, no watermark" },
  { id: "cinematic", label: "Cinematic", suffix: "cinematic still, motivated lighting, shallow depth of field" },
  { id: "illustration", label: "Illustration", suffix: "editorial illustration, refined line and color, no watermark" },
  { id: "product", label: "Product", suffix: "studio product photography, clean backdrop, precise lighting" },
  { id: "poster", label: "Poster", suffix: "graphic poster, sharp typography, print-ready composition" },
];

const GENERATE_EXAMPLES = [
  "A concert poster for a synthwave band, bold retro typography, sharp small print",
  "Ceramic mug on linen, north window light, large format product shot",
  "Quiet coastal road at blue hour, long exposure, analogue photography",
  "Isometric diagram of a mechanical watch, technical illustration",
];

const EDIT_EXAMPLES = [
  "Keep the subject. Replace the background with a marble kitchen at dawn",
  "Make it night, neon reflections, keep the pose",
  "Combine these into one scene, cinematic light",
  "Change the outfit to a black wool coat, keep the face",
];

const PHASES = ["Reading", "Rendering", "Finishing"];

export function GenerateView() {
  const openInDarkroom = useStudio((s) => s.openInDarkroom);
  const archivePhotograph = useStudio((s) => s.archivePhotograph);
  const imagineRefs = useStudio((s) => s.imagineRefs);
  const addImagineRef = useStudio((s) => s.addImagineRef);
  const removeImagineRef = useStudio((s) => s.removeImagineRef);
  const fileRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState<AspectRatio>("auto");
  const [styleId, setStyleId] = useState("open");
  const [count, setCount] = useState<1 | 2>(1);
  const [resolution, setResolution] = useState<"1k" | "2k">("1k");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState(0);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [results, setResults] = useState<ImagineResult[]>([]);

  const editing = imagineRefs.length > 0;

  useEffect(() => {
    void getAiStatus().then((s) => setAvailable(s.available));
  }, []);

  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => setPhase((p) => (p + 1) % PHASES.length), 1400);
    return () => window.clearInterval(id);
  }, [busy]);

  const fullPrompt = useMemo(() => {
    const style = STYLES.find((s) => s.id === styleId);
    const cleaned = prompt.trim();
    if (!cleaned) return "";
    if (!style?.suffix) return cleaned;
    return `${cleaned}, ${style.suffix}`;
  }, [prompt, styleId]);

  const attachFiles = async (files: FileList | File[]) => {
    const images = [...files].filter((f) => f.type.startsWith("image/"));
    for (const file of images) {
      try {
        const source = await sourceFromBlob(file, "upload");
        const ok = await addImagineRef(source.dataUrl);
        if (!ok) {
          toast.error("Up to three reference images");
          break;
        }
      } catch {
        toast.error("Could not read that image");
      }
    }
  };

  const run = async () => {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setPhase(0);
    try {
      const packedRefs = await Promise.all(
        imagineRefs.map((ref) => jpegForApi(ref.dataUrl, 1024, 0.82)),
      );
      const res = editing
        ? await editImages({ data: { prompt: fullPrompt, images: packedRefs } })
        : await generateImages({
            data: {
              prompt: fullPrompt,
              aspectRatio: aspect,
              n: resolution === "2k" ? 1 : count,
              resolution,
            },
          });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const next: ImagineResult[] = [];
      for (const dataUrl of res.dataUrls) {
        const img = await loadImage(dataUrl);
        await archivePhotograph({
          dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
          kind: editing ? "edited" : "generated",
          prompt: prompt.trim(),
        });
        next.push({
          id: crypto.randomUUID(),
          dataUrl,
          prompt: prompt.trim(),
        });
      }
      setResults(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Imagine failed");
    } finally {
      setBusy(false);
    }
  };

  const openResult = async (dataUrl: string, resultPrompt: string) => {
    const source = await sourceFromBlob(dataUrlToBlob(dataUrl), "generated", resultPrompt);
    openInDarkroom(source);
  };

  const examples = editing ? EDIT_EXAMPLES : GENERATE_EXAMPLES;
  const lockedCount = resolution === "2k" ? 1 : count;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">
          Imagine
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight tracking-tight italic sm:text-5xl">
          {editing ? "Describe the edit." : "Describe an image."}
        </h1>
        <p className="mt-3 max-w-prose text-muted">
          Same model as Grok Imagine. Generate from a prompt, or attach up to three
          images and edit them in plain language.
        </p>
      </div>

      {available === false && (
        <div className="rounded-xl bg-surface px-5 py-4 text-sm text-muted shadow-[var(--shadow-border)]">
          Imagine is unavailable right now. You can still finish photographs in the
          darkroom.
        </div>
      )}

      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          {imagineRefs.map((ref, index) => (
            <div key={ref.id} className="relative">
              <img
                src={ref.dataUrl}
                alt={`Reference ${index + 1}`}
                className="size-20 rounded-md object-cover shadow-[var(--shadow-border)]"
              />
              <button
                type="button"
                aria-label="Remove reference"
                onClick={() => removeImagineRef(ref.id)}
                className="absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full bg-accent text-accent-fg"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {imagineRefs.length < 3 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex size-20 flex-col items-center justify-center gap-1 rounded-md bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg"
            >
              <ImagePlus className="size-4" />
              <span className="text-[10px] font-medium tracking-wide uppercase">
                {imagineRefs.length === 0 ? "Reference" : "Add"}
              </span>
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void attachFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void run();
            }
          }}
          placeholder={
            editing
              ? "Keep the face. Put them on a rainy Tokyo street at night"
              : "A concert poster for a synthwave band, bold retro typography"
          }
          maxLength={800}
          className="min-h-36"
        />

        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setPrompt(example)}
              className="rounded-full bg-surface px-3 py-2 text-left text-xs text-muted shadow-[var(--shadow-border)] transition-colors duration-[var(--motion-quick)] hover:text-fg"
            >
              {example}
            </button>
          ))}
        </div>

        {!editing && (
          <div>
            <p className="mb-2 text-xs font-medium tracking-wide text-subtle uppercase">
              Frame
            </p>
            <div className="flex flex-wrap gap-2">
              {ASPECTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAspect(item.id)}
                  className={cn(
                    "flex h-11 items-center gap-2 rounded-md px-3 text-sm transition-colors duration-[var(--motion-quick)]",
                    aspect === item.id
                      ? "bg-accent text-accent-fg"
                      : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-medium tracking-wide text-subtle uppercase">
            Look
          </p>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStyleId(item.id)}
                className={cn(
                  "h-11 rounded-md px-3 text-sm transition-colors duration-[var(--motion-quick)]",
                  styleId === item.id
                    ? "bg-accent text-accent-fg"
                    : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {!editing && (
          <div className="flex flex-wrap gap-4">
            <div>
              <p className="mb-2 text-xs font-medium tracking-wide text-subtle uppercase">
                Variations
              </p>
              <div className="flex gap-2">
                {([1, 2] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={resolution === "2k" && n === 2}
                    onClick={() => setCount(n)}
                    className={cn(
                      "h-11 min-w-11 rounded-md px-3 text-sm",
                      lockedCount === n
                        ? "bg-accent text-accent-fg"
                        : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium tracking-wide text-subtle uppercase">
                Resolution
              </p>
              <div className="flex gap-2">
                {(["1k", "2k"] as const).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() => {
                      setResolution(res);
                      if (res === "2k") setCount(1);
                    }}
                    className={cn(
                      "h-11 rounded-md px-3 text-sm uppercase",
                      resolution === res
                        ? "bg-accent text-accent-fg"
                        : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg",
                    )}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <Button
            type="submit"
            size="lg"
            disabled={busy || !prompt.trim() || available === false}
          >
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <WandSparkles className="size-4" />
            )}
            {busy ? PHASES[phase] : editing ? "Edit" : "Generate"}
          </Button>
          <p className="text-xs text-subtle">⌘ Enter</p>
        </div>
      </form>

      <div
        className={cn(
          "grid gap-3",
          results.length > 1 ? "sm:grid-cols-2" : "grid-cols-1",
        )}
      >
        {results.length === 0 && busy && (
          <div className="checkerboard relative min-h-72 overflow-hidden rounded-xl shadow-[var(--shadow-border)] lg:min-h-[28rem]">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="h-px w-40 film-shimmer" />
              <p className="font-display text-2xl italic">{PHASES[phase]}</p>
              <p className="text-sm text-muted">This takes a short moment.</p>
            </div>
          </div>
        )}
        {results.map((item) => (
          <article
            key={item.id}
            className="overflow-hidden rounded-xl bg-surface shadow-[var(--shadow-border)]"
          >
            <div className="checkerboard relative min-h-64">
              <img
                src={item.dataUrl}
                alt={item.prompt}
                className="mx-auto max-h-[36rem] w-full object-contain"
              />
            </div>
            <div className="flex flex-wrap gap-2 p-3">
              <Button size="sm" onClick={() => void openResult(item.dataUrl, item.prompt)}>
                Darkroom
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  void addImagineRef(item.dataUrl).then((ok) => {
                    if (!ok) toast.error("Up to three reference images");
                    else toast("Using as reference");
                  });
                }}
              >
                Use as reference
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = item.dataUrl;
                  a.download = "lumen-imagine.jpg";
                  a.click();
                }}
              >
                Download
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
