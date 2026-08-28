import { useEffect, type DragEvent } from "react";
import { Aperture } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useStudio } from "@/lib/studio-store";
import { sourceFromBlob } from "@/lib/image-engine";
import type { Mode } from "@/lib/types";
import { GenerateView } from "./generate-view";
import { EditorView } from "./editor-view";
import { LibraryView } from "./library-view";

const NAV: { id: Mode; label: string }[] = [
  { id: "generate", label: "Imagine" },
  { id: "darkroom", label: "Darkroom" },
  { id: "archive", label: "Archive" },
];

export function AppShell() {
  const mode = useStudio((s) => s.mode);
  const setMode = useStudio((s) => s.setMode);
  const openInDarkroom = useStudio((s) => s.openInDarkroom);
  const addImagineRef = useStudio((s) => s.addImagineRef);
  const refreshLibrary = useStudio((s) => s.refreshLibrary);

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  const ingestImage = async (file: File) => {
    const source = await sourceFromBlob(file, "upload");
    if (mode === "generate") {
      const ok = await addImagineRef(source.dataUrl);
      if (!ok) toast.error("Up to three reference images");
      else toast("Attached as reference");
      return;
    }
    openInDarkroom(source);
    toast("Opened in the darkroom");
  };

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) =>
        i.type.startsWith("image/"),
      );
      if (!item) return;
      const file = item.getAsFile();
      if (!file) return;
      e.preventDefault();
      try {
        await ingestImage(file);
      } catch {
        toast.error("Could not open that image");
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;
    try {
      if (mode === "generate") {
        for (const file of files.slice(0, 3)) await ingestImage(file);
      } else if (files[0]) {
        await ingestImage(files[0]);
      }
    } catch {
      toast.error("Could not open that image");
    }
  };

  return (
    <div
      className="flex min-h-dvh flex-col bg-bg"
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-bg/92 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-2.5">
          <Aperture className="size-5 text-fg" strokeWidth={1.6} />
          <div className="leading-tight">
            <p className="font-display text-xl italic tracking-tight">Lumen</p>
            <p className="hidden text-xs text-subtle sm:block">Imagine studio</p>
          </div>
        </div>
        <nav className="flex rounded-lg bg-surface p-1 shadow-[var(--shadow-border)]">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={cn(
                "h-9 rounded-md px-3 text-sm font-medium transition-colors duration-[var(--motion-quick)] ease-[var(--ease-out)] sm:px-4",
                mode === item.id
                  ? "bg-accent text-accent-fg"
                  : "text-muted hover:text-fg",
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        {mode === "generate" && <GenerateView />}
        {mode === "darkroom" && <EditorView />}
        {mode === "archive" && <LibraryView />}
      </main>
    </div>
  );
}
