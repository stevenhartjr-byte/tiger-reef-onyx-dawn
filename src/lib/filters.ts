import type { Adjustments, FilterId } from "./types";
import { DEFAULT_ADJUSTMENTS } from "./types";

export type FilterRecipe = {
  id: FilterId;
  name: string;
  adj: Partial<Adjustments>;
};

export const FILTERS: FilterRecipe[] = [
  { id: "original", name: "Original", adj: {} },
  {
    id: "mono",
    name: "Mono",
    adj: { grayscale: 100, contrast: 12, fade: 4 },
  },
  {
    id: "silver",
    name: "Silver",
    adj: { grayscale: 100, contrast: 8, temperature: -18, fade: 10, vignette: 12 },
  },
  {
    id: "porcelain",
    name: "Porcelain",
    adj: { contrast: -16, fade: 22, shadows: 18, saturation: -12, temperature: 8 },
  },
  {
    id: "ember",
    name: "Ember",
    adj: { temperature: 32, saturation: 8, fade: 10, vignette: 22, contrast: 6 },
  },
  {
    id: "atlantic",
    name: "Atlantic",
    adj: { temperature: -28, contrast: 14, saturation: -8, vignette: 16, highlights: -10 },
  },
  {
    id: "noir",
    name: "Noir",
    adj: { grayscale: 100, contrast: 36, fade: -8, vignette: 42, grain: 18, highlights: -16 },
  },
  {
    id: "citrus",
    name: "Citrus",
    adj: { saturation: 22, temperature: 18, contrast: 14, highlights: 8 },
  },
  {
    id: "fog",
    name: "Fog",
    adj: { fade: 34, contrast: -22, saturation: -18, temperature: -8, grain: 8 },
  },
];

export function mixAdjustments(
  filterId: FilterId,
  user: Adjustments,
): Adjustments {
  const recipe = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const mixed = { ...DEFAULT_ADJUSTMENTS };
  (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof Adjustments)[]).forEach((key) => {
    const base = recipe.adj[key] ?? 0;
    mixed[key] = clamp(base + user[key], -100, 100);
  });
  return mixed;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}
