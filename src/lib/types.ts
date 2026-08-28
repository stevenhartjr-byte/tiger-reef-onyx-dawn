export type Mode = "generate" | "darkroom" | "archive";

export type Adjustments = {
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  saturation: number;
  temperature: number;
  tint: number;
  fade: number;
  vignette: number;
  grain: number;
  grayscale: number;
};

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  fade: 0,
  vignette: 0,
  grain: 0,
  grayscale: 0,
};

export type FilterId =
  | "original"
  | "mono"
  | "silver"
  | "porcelain"
  | "ember"
  | "atlantic"
  | "noir"
  | "citrus"
  | "fog";

export type CropRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export const FULL_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export type TextLayer = {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  color: "paper" | "ink" | "dim";
};

export type SourceOrigin = "upload" | "generated" | "sample" | "restyle";

export type SourceImage = {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  prompt?: string;
  origin: SourceOrigin;
};

export type LibraryItem = {
  id: string;
  createdAt: number;
  kind: "generated" | "edited" | "upload";
  prompt?: string;
  dataUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
};

export type EditorSnapshot = {
  source: SourceImage;
  adjustments: Adjustments;
  filterId: FilterId;
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
  straighten: number;
  texts: TextLayer[];
};

export type AspectRatio = "auto" | "1:1" | "4:5" | "3:2" | "16:9" | "9:16" | "4:3";

export type ImagineRef = {
  id: string;
  dataUrl: string;
};

export type ImagineResult = {
  id: string;
  dataUrl: string;
  prompt: string;
};
