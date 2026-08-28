import { createServerFn } from "@tanstack/react-start";

const MODEL = "grok-imagine-image-2.0";
const MAX_PROMPT = 1500;
let inFlight = 0;

type ImageItem = { url?: string; b64_json?: string };

async function toDataUrl(item: ImageItem): Promise<string> {
  if (item.b64_json) {
    const raw = item.b64_json.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
    return `data:image/jpeg;base64,${raw}`;
  }
  if (item.url) {
    const res = await fetch(item.url);
    if (!res.ok) throw new Error("Could not retrieve the image");
    const buf = Buffer.from(await res.arrayBuffer());
    const mime = res.headers.get("content-type") || "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  }
  throw new Error("The studio returned an empty frame");
}

function requireKey(): string | { ok: false; error: string } {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return { ok: false, error: "Imagine is unavailable right now." };
  return apiKey;
}

function busy() {
  return { ok: false as const, error: "The studio is busy. Try again in a moment." };
}

export const getAiStatus = createServerFn({ method: "GET" }).handler(async () => {
  return { available: Boolean(process.env.XAI_API_KEY) };
});

export const generateImages = createServerFn({ method: "POST" })
  .validator((input: {
    prompt: string;
    aspectRatio: string;
    n?: number;
    resolution?: "1k" | "2k";
  }) => {
    const prompt = (input.prompt ?? "").trim();
    if (!prompt) throw new Error("Write a prompt first");
    if (prompt.length > MAX_PROMPT) throw new Error("Prompt is too long");
    const n = Math.min(2, Math.max(1, Math.floor(input.n ?? 1)));
    const resolution = input.resolution === "2k" ? "2k" : "1k";
    return {
      prompt,
      aspectRatio: input.aspectRatio || "auto",
      n: resolution === "2k" ? 1 : n,
      resolution,
    };
  })
  .handler(async ({ data }) => {
    const key = requireKey();
    if (typeof key !== "string") return key;
    if (inFlight >= 2) return busy();
    inFlight += 1;
    try {
      const res = await fetch("https://api.x.ai/v1/images/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: MODEL,
          prompt: data.prompt,
          n: data.n,
          aspect_ratio: data.aspectRatio,
          resolution: data.resolution,
          quality: "medium",
          response_format: "b64_json",
        }),
      });
      if (!res.ok) {
        if (res.status === 400) {
          return { ok: false as const, error: "That prompt could not be used. Try a different description." };
        }
        return { ok: false as const, error: `Generation failed (${res.status})` };
      }
      const body = (await res.json()) as { data?: ImageItem[] };
      const items = body.data ?? [];
      if (items.length === 0) return { ok: false as const, error: "No image came back. Try again." };
      const dataUrls = await Promise.all(items.map((item) => toDataUrl(item)));
      return { ok: true as const, dataUrls };
    } catch {
      return { ok: false as const, error: "Generation failed. Try again." };
    } finally {
      inFlight -= 1;
    }
  });

export const editImages = createServerFn({ method: "POST" })
  .validator((input: { prompt: string; images: string[] }) => {
    const prompt = (input.prompt ?? "").trim();
    if (!prompt) throw new Error("Describe the edit first");
    if (prompt.length > MAX_PROMPT) throw new Error("Prompt is too long");
    const images = (input.images ?? []).filter((img) => img.startsWith("data:image/"));
    if (images.length < 1) throw new Error("Attach at least one image");
    if (images.length > 3) throw new Error("Use up to three reference images");
    if (images.some((img) => img.length > 1_800_000)) {
      throw new Error("One of those images is too large to edit");
    }
    return { prompt, images: images.slice(0, 3) };
  })
  .handler(async ({ data }) => {
    const key = requireKey();
    if (typeof key !== "string") return key;
    if (inFlight >= 2) return busy();
    inFlight += 1;
    try {
      const refs = data.images.map((url) => ({ url, type: "image_url" as const }));
      const payload: Record<string, unknown> = {
        model: MODEL,
        prompt: data.prompt,
        image: refs[0],
        response_format: "b64_json",
      };
      if (refs.length > 1) payload.images = refs;
      const res = await fetch("https://api.x.ai/v1/images/edits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        if (res.status === 400) {
          return { ok: false as const, error: "That edit could not be applied. Try a different instruction." };
        }
        return { ok: false as const, error: `Edit failed (${res.status})` };
      }
      const body = (await res.json()) as { data?: ImageItem[]; url?: string };
      const items = body.data ?? (body.url ? [{ url: body.url }] : []);
      if (items.length === 0) return { ok: false as const, error: "No image came back. Try again." };
      const dataUrls = await Promise.all(items.map((item) => toDataUrl(item)));
      return { ok: true as const, dataUrls };
    } catch {
      return { ok: false as const, error: "Edit failed. Try again." };
    } finally {
      inFlight -= 1;
    }
  });
