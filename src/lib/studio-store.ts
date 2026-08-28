import { create } from "zustand";
import type { ImagineRef, LibraryItem, Mode, SourceImage } from "./types";
import { deleteLibraryItem, listLibrary, saveLibraryItem } from "./library";
import { jpegForApi, makeThumb } from "./image-engine";

type StudioState = {
  mode: Mode;
  source: SourceImage | null;
  imagineRefs: ImagineRef[];
  library: LibraryItem[];
  libraryLoaded: boolean;
  setMode: (mode: Mode) => void;
  setSource: (source: SourceImage | null) => void;
  openInDarkroom: (source: SourceImage) => void;
  addImagineRef: (dataUrl: string) => Promise<boolean>;
  removeImagineRef: (id: string) => void;
  clearImagineRefs: () => void;
  openInImagine: (dataUrl: string) => Promise<boolean>;
  refreshLibrary: () => Promise<void>;
  archivePhotograph: (input: {
    dataUrl: string;
    width: number;
    height: number;
    kind: LibraryItem["kind"];
    prompt?: string;
  }) => Promise<LibraryItem>;
  removeFromArchive: (id: string) => Promise<void>;
};

export const useStudio = create<StudioState>((set, get) => ({
  mode: "generate",
  source: null,
  imagineRefs: [],
  library: [],
  libraryLoaded: false,
  setMode: (mode) => set({ mode }),
  setSource: (source) => set({ source }),
  openInDarkroom: (source) => set({ source, mode: "darkroom" }),
  addImagineRef: async (dataUrl) => {
    if (get().imagineRefs.length >= 3) return false;
    const packed = await jpegForApi(dataUrl, 1024, 0.82);
    set({
      imagineRefs: [...get().imagineRefs, { id: crypto.randomUUID(), dataUrl: packed }],
    });
    return true;
  },
  removeImagineRef: (id) => {
    set({ imagineRefs: get().imagineRefs.filter((r) => r.id !== id) });
  },
  clearImagineRefs: () => set({ imagineRefs: [] }),
  openInImagine: async (dataUrl) => {
    get().clearImagineRefs();
    const ok = await get().addImagineRef(dataUrl);
    set({ mode: "generate" });
    return ok;
  },
  refreshLibrary: async () => {
    try {
      const library = await listLibrary();
      set({ library, libraryLoaded: true });
    } catch {
      set({ libraryLoaded: true });
    }
  },
  archivePhotograph: async ({ dataUrl, width, height, kind, prompt }) => {
    const thumbUrl = await makeThumb(dataUrl);
    const item: LibraryItem = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      kind,
      prompt,
      dataUrl,
      thumbUrl,
      width,
      height,
    };
    await saveLibraryItem(item);
    set({ library: [item, ...get().library.filter((x) => x.id !== item.id)] });
    return item;
  },
  removeFromArchive: async (id) => {
    await deleteLibraryItem(id);
    set({ library: get().library.filter((x) => x.id !== id) });
  },
}));
