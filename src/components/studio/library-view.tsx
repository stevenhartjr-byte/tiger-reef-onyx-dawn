import { Download, Trash2, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/lib/studio-store";
import { dataUrlToBlob, sourceFromBlob } from "@/lib/image-engine";

export function LibraryView() {
  const library = useStudio((s) => s.library);
  const loaded = useStudio((s) => s.libraryLoaded);
  const openInDarkroom = useStudio((s) => s.openInDarkroom);
  const openInImagine = useStudio((s) => s.openInImagine);
  const removeFromArchive = useStudio((s) => s.removeFromArchive);
  const setMode = useStudio((s) => s.setMode);

  const open = async (dataUrl: string, prompt?: string) => {
    const source = await sourceFromBlob(dataUrlToBlob(dataUrl), "upload", prompt);
    openInDarkroom(source);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <div>
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">
          Archive
        </p>
        <h1 className="mt-3 font-display text-4xl italic tracking-tight">Kept stills</h1>
        <p className="mt-2 text-muted">Stored on this device. Nothing leaves the studio.</p>
      </div>

      {!loaded ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-lg bg-surface" />
          ))}
        </div>
      ) : library.length === 0 ? (
        <div className="rounded-xl bg-surface px-6 py-16 text-center shadow-[var(--shadow-border)]">
          <p className="font-display text-2xl italic">Nothing filed yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Generate an image or finish one in the darkroom, then save it here.
          </p>
          <Button className="mt-6" onClick={() => setMode("generate")}>
            Make one
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {library.map((item) => (
            <article
              key={item.id}
              className="group relative overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-border)]"
            >
              <button
                type="button"
                onClick={() => void open(item.dataUrl, item.prompt)}
                className="block w-full"
              >
                <img
                  src={item.thumbUrl}
                  alt={item.prompt || "Archived photograph"}
                  className="aspect-[4/5] w-full object-cover"
                />
              </button>
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <p className="truncate text-xs text-muted">
                  {item.kind === "generated"
                    ? "Generated"
                    : item.kind === "edited"
                      ? "Finished"
                      : "Upload"}
                </p>
                <div className="flex">
                  <button
                    type="button"
                    className="grid size-9 place-items-center text-muted hover:text-fg"
                    onClick={() => {
                      void openInImagine(item.dataUrl).then((ok) => {
                        if (!ok) toast.error("Up to three reference images");
                      });
                    }}
                    aria-label="Edit in Imagine"
                  >
                    <WandSparkles className="size-4" />
                  </button>
                  <button
                    type="button"
                    className="grid size-9 place-items-center text-muted hover:text-fg"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = item.dataUrl;
                      a.download = `lumen-${item.id.slice(0, 6)}.jpg`;
                      a.click();
                    }}
                    aria-label="Download"
                  >
                    <Download className="size-4" />
                  </button>
                  <button
                    type="button"
                    className="grid size-9 place-items-center text-muted hover:text-danger"
                    onClick={() => {
                      void removeFromArchive(item.id);
                      toast("Removed from archive");
                    }}
                    aria-label="Delete"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
