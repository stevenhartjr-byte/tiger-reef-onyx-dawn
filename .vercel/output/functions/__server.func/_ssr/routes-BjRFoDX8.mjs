import { i as __toESM } from "../_runtime.mjs";
import { o as require_jsx_runtime, r as Slot, s as require_react } from "../_libs/@radix-ui/react-collection+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { _ as Download, a as Type, b as Aperture, c as SlidersHorizontal, d as RotateCcw, f as Redo2, g as FlipHorizontal, h as FlipVertical, i as Undo2, l as Save, m as ImagePlus, n as WandSparkles, p as LoaderCircle, r as Upload, s as Trash2, t as X, u as RotateCw, v as Crop, y as Blend } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as create } from "../_libs/zustand.mjs";
import { i as SliderTrack, n as SliderRange, r as SliderThumb, t as Slider$1 } from "../_libs/@radix-ui/react-slider+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BjRFoDX8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var DB_NAME = "lumen-archive";
var STORE = "photographs";
var DB_VERSION = 1;
var MAX_ITEMS = 36;
function openDb() {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);
		req.onupgradeneeded = () => {
			const db = req.result;
			if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Archive unavailable"));
	});
}
async function listLibrary() {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
		req.onsuccess = () => {
			resolve(req.result.sort((a, b) => b.createdAt - a.createdAt));
		};
		req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("Could not read archive"));
	});
}
async function saveLibraryItem(item) {
	const db = await openDb();
	const existing = await listLibrary();
	if (existing.length >= MAX_ITEMS) {
		const drop = existing.slice(35);
		await Promise.all(drop.map((d) => deleteLibraryItem(d.id)));
	}
	await new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).put(item);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("Could not save"));
	});
}
async function deleteLibraryItem(id) {
	const db = await openDb();
	await new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, "readwrite");
		tx.objectStore(STORE).delete(id);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? /* @__PURE__ */ new Error("Could not delete"));
	});
}
var DEFAULT_ADJUSTMENTS = {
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
	grayscale: 0
};
var FULL_CROP = {
	x: 0,
	y: 0,
	width: 1,
	height: 1
};
var FILTERS = [
	{
		id: "original",
		name: "Original",
		adj: {}
	},
	{
		id: "mono",
		name: "Mono",
		adj: {
			grayscale: 100,
			contrast: 12,
			fade: 4
		}
	},
	{
		id: "silver",
		name: "Silver",
		adj: {
			grayscale: 100,
			contrast: 8,
			temperature: -18,
			fade: 10,
			vignette: 12
		}
	},
	{
		id: "porcelain",
		name: "Porcelain",
		adj: {
			contrast: -16,
			fade: 22,
			shadows: 18,
			saturation: -12,
			temperature: 8
		}
	},
	{
		id: "ember",
		name: "Ember",
		adj: {
			temperature: 32,
			saturation: 8,
			fade: 10,
			vignette: 22,
			contrast: 6
		}
	},
	{
		id: "atlantic",
		name: "Atlantic",
		adj: {
			temperature: -28,
			contrast: 14,
			saturation: -8,
			vignette: 16,
			highlights: -10
		}
	},
	{
		id: "noir",
		name: "Noir",
		adj: {
			grayscale: 100,
			contrast: 36,
			fade: -8,
			vignette: 42,
			grain: 18,
			highlights: -16
		}
	},
	{
		id: "citrus",
		name: "Citrus",
		adj: {
			saturation: 22,
			temperature: 18,
			contrast: 14,
			highlights: 8
		}
	},
	{
		id: "fog",
		name: "Fog",
		adj: {
			fade: 34,
			contrast: -22,
			saturation: -18,
			temperature: -8,
			grain: 8
		}
	}
];
function mixAdjustments(filterId, user) {
	const recipe = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
	const mixed = { ...DEFAULT_ADJUSTMENTS };
	Object.keys(DEFAULT_ADJUSTMENTS).forEach((key) => {
		const base = recipe.adj[key] ?? 0;
		mixed[key] = clamp(base + user[key], -100, 100);
	});
	return mixed;
}
function clamp(n, min, max) {
	return Math.min(max, Math.max(min, n));
}
var MAX_EDIT_EDGE = 2400;
var MAX_PREVIEW_EDGE = 1400;
var MAX_EXPORT_EDGE = 2400;
function loadImage(src) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(/* @__PURE__ */ new Error("Could not read that image"));
		img.src = src;
	});
}
async function sourceFromBlob(blob, origin = "upload", prompt) {
	const bitmap = await createImageBitmap(blob);
	const scale = Math.min(1, MAX_EDIT_EDGE / Math.max(bitmap.width, bitmap.height));
	const width = Math.max(1, Math.round(bitmap.width * scale));
	const height = Math.max(1, Math.round(bitmap.height * scale));
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas is unavailable");
	ctx.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();
	const dataUrl = canvas.toDataURL("image/jpeg", .92);
	return {
		id: crypto.randomUUID(),
		dataUrl,
		width,
		height,
		origin,
		prompt
	};
}
async function sourceFromUrl(url, origin, prompt) {
	const res = await fetch(url);
	if (!res.ok) throw new Error("Could not load the photograph");
	return sourceFromBlob(await res.blob(), origin, prompt);
}
function dataUrlToBlob(dataUrl) {
	const [header, body] = dataUrl.split(",");
	const mime = header.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
	const binary = atob(body ?? "");
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return new Blob([bytes], { type: mime });
}
function makeThumb(dataUrl, edge = 480) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => {
			const scale = Math.min(1, edge / Math.max(img.width, img.height));
			const canvas = document.createElement("canvas");
			canvas.width = Math.max(1, Math.round(img.width * scale));
			canvas.height = Math.max(1, Math.round(img.height * scale));
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				reject(/* @__PURE__ */ new Error("Canvas is unavailable"));
				return;
			}
			ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
			resolve(canvas.toDataURL("image/jpeg", .72));
		};
		img.onerror = () => reject(/* @__PURE__ */ new Error("Could not make a thumbnail"));
		img.src = dataUrl;
	});
}
function cssFilter(adj) {
	const brightness = 1 + adj.exposure / 100 + adj.shadows / 280 - adj.highlights / 320 + adj.fade / 400;
	const contrast = 1 + adj.contrast / 100 - adj.fade / 220 + adj.highlights / 500;
	const saturate = 1 + adj.saturation / 100;
	const grayscale = clamp(adj.grayscale, 0, 100) / 100;
	const sepia = Math.max(0, adj.temperature) / 280;
	const hue = adj.tint * .35;
	return [
		`brightness(${brightness})`,
		`contrast(${contrast})`,
		`saturate(${saturate})`,
		`grayscale(${grayscale})`,
		`sepia(${sepia})`,
		`hue-rotate(${hue}deg)`
	].join(" ");
}
function orientedSize(width, height, rotation) {
	if (rotation === 90 || rotation === 270) return {
		width: height,
		height: width
	};
	return {
		width,
		height
	};
}
function noiseTile(size = 128) {
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (!ctx) return canvas;
	const image = ctx.createImageData(size, size);
	const data = image.data;
	for (let i = 0; i < data.length; i += 4) {
		const v = 110 + Math.random() * 80;
		data[i] = v;
		data[i + 1] = v;
		data[i + 2] = v;
		data[i + 3] = 255;
	}
	ctx.putImageData(image, 0, 0);
	return canvas;
}
var grainTile = null;
function getGrainTile() {
	if (!grainTile) grainTile = noiseTile();
	return grainTile;
}
function bakeOrientation(image, rotation, flipH, flipV) {
	const srcW = image.naturalWidth || image.width;
	const srcH = image.naturalHeight || image.height;
	const size = orientedSize(srcW, srcH, rotation);
	const canvas = document.createElement("canvas");
	canvas.width = size.width;
	canvas.height = size.height;
	const ctx = canvas.getContext("2d");
	if (!ctx) return canvas;
	ctx.translate(size.width / 2, size.height / 2);
	ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
	ctx.rotate(rotation * Math.PI / 180);
	ctx.drawImage(image, -srcW / 2, -srcH / 2);
	return canvas;
}
function coverScale(width, height, angle) {
	const c = Math.abs(Math.cos(angle));
	const s = Math.abs(Math.sin(angle));
	return Math.max((width * c + height * s) / width, (width * s + height * c) / height);
}
function renderPhotograph(input, maxEdge) {
	const { image, crop, rotation, flipH, flipV, straighten, adjustments, texts } = input;
	const oriented = bakeOrientation(image, rotation, flipH, flipV);
	const cx = crop.x * oriented.width;
	const cy = crop.y * oriented.height;
	const cw = Math.max(1, crop.width * oriented.width);
	const ch = Math.max(1, crop.height * oriented.height);
	const scale = Math.min(1, maxEdge / Math.max(cw, ch));
	const outW = Math.max(1, Math.round(cw * scale));
	const outH = Math.max(1, Math.round(ch * scale));
	const angle = straighten * Math.PI / 180;
	const cover = coverScale(outW, outH, angle);
	const canvas = document.createElement("canvas");
	canvas.width = outW;
	canvas.height = outH;
	const ctx = canvas.getContext("2d");
	if (!ctx) return canvas;
	ctx.save();
	ctx.translate(outW / 2, outH / 2);
	ctx.rotate(angle);
	ctx.filter = cssFilter(adjustments);
	ctx.drawImage(oriented, cx, cy, cw, ch, -(outW * cover) / 2, -(outH * cover) / 2, outW * cover, outH * cover);
	ctx.restore();
	if (adjustments.temperature !== 0) {
		ctx.save();
		ctx.globalCompositeOperation = "soft-light";
		const t = Math.abs(adjustments.temperature) / 220;
		ctx.fillStyle = adjustments.temperature > 0 ? `rgba(232, 176, 110, ${t})` : `rgba(110, 150, 210, ${t})`;
		ctx.fillRect(0, 0, outW, outH);
		ctx.restore();
	}
	if (adjustments.fade > 0) {
		ctx.save();
		ctx.globalCompositeOperation = "screen";
		ctx.fillStyle = `rgba(245, 243, 236, ${adjustments.fade / 280})`;
		ctx.fillRect(0, 0, outW, outH);
		ctx.restore();
	}
	if (adjustments.vignette > 0) {
		const vx = outW / 2;
		const vy = outH / 2;
		const r = Math.hypot(vx, vy);
		const g = ctx.createRadialGradient(vx, vy, r * .28, vx, vy, r);
		g.addColorStop(0, "rgba(0,0,0,0)");
		g.addColorStop(1, `rgba(0,0,0,${adjustments.vignette / 115})`);
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, outW, outH);
	}
	if (adjustments.grain > 0) {
		ctx.save();
		ctx.globalAlpha = adjustments.grain / 220;
		ctx.globalCompositeOperation = "overlay";
		const tile = getGrainTile();
		const pattern = ctx.createPattern(tile, "repeat");
		if (pattern) {
			ctx.fillStyle = pattern;
			ctx.fillRect(0, 0, outW, outH);
		}
		ctx.restore();
	}
	if (texts.length > 0) {
		ctx.save();
		ctx.textBaseline = "middle";
		ctx.textAlign = "center";
		for (const layer of texts) {
			if (!layer.text.trim()) continue;
			ctx.font = `500 ${Math.max(12, layer.size * Math.min(outW, outH))}px "Instrument Serif", Georgia, serif`;
			ctx.fillStyle = layer.color === "ink" ? "#0c0c0d" : layer.color === "dim" ? "rgba(244,243,239,0.55)" : "#f4f3ef";
			ctx.shadowColor = layer.color === "ink" ? "transparent" : "rgba(0,0,0,0.35)";
			ctx.shadowBlur = layer.color === "ink" ? 0 : 8;
			ctx.fillText(layer.text, layer.x * outW, layer.y * outH);
		}
		ctx.restore();
	}
	return canvas;
}
async function renderSource(source, opts, preview) {
	const image = await loadImage(source.dataUrl);
	return renderPhotograph({
		...opts,
		image
	}, preview ? MAX_PREVIEW_EDGE : MAX_EXPORT_EDGE);
}
function downloadCanvas(canvas, name, type) {
	const url = canvas.toDataURL(type, type === "image/jpeg" ? .94 : void 0);
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	a.click();
}
async function jpegForApi(sourceDataUrl, maxEdge = 1280, quality = .82) {
	const image = await loadImage(sourceDataUrl);
	const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(image.width * scale));
	canvas.height = Math.max(1, Math.round(image.height * scale));
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas is unavailable");
	ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
	return canvas.toDataURL("image/jpeg", quality);
}
var SAMPLE_PHOTOS = [
	{
		id: "still-life",
		title: "Still life",
		src: "/samples/still-life.jpg",
		caption: "Peaches, north light"
	},
	{
		id: "portrait",
		title: "Portrait",
		src: "/samples/portrait.jpg",
		caption: "Window, late day"
	},
	{
		id: "architecture",
		title: "Architecture",
		src: "/samples/architecture.jpg",
		caption: "Sun and concrete"
	},
	{
		id: "coast",
		title: "Coast",
		src: "/samples/coast.jpg",
		caption: "Blue hour sea"
	}
];
var useStudio = create((set, get) => ({
	mode: "generate",
	source: null,
	imagineRefs: [],
	library: [],
	libraryLoaded: false,
	setMode: (mode) => set({ mode }),
	setSource: (source) => set({ source }),
	openInDarkroom: (source) => set({
		source,
		mode: "darkroom"
	}),
	addImagineRef: async (dataUrl) => {
		if (get().imagineRefs.length >= 3) return false;
		const packed = await jpegForApi(dataUrl, 1024, .82);
		set({ imagineRefs: [...get().imagineRefs, {
			id: crypto.randomUUID(),
			dataUrl: packed
		}] });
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
			set({
				library: await listLibrary(),
				libraryLoaded: true
			});
		} catch {
			set({ libraryLoaded: true });
		}
	},
	archivePhotograph: async ({ dataUrl, width, height, kind, prompt }) => {
		const thumbUrl = await makeThumb(dataUrl);
		const item = {
			id: crypto.randomUUID(),
			createdAt: Date.now(),
			kind,
			prompt,
			dataUrl,
			thumbUrl,
			width,
			height
		};
		await saveLibraryItem(item);
		set({ library: [item, ...get().library.filter((x) => x.id !== item.id)] });
		return item;
	},
	removeFromArchive: async (id) => {
		await deleteLibraryItem(id);
		set({ library: get().library.filter((x) => x.id !== id) });
	}
}));
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none transition-[color,background-color,opacity,transform,box-shadow] duration-[var(--motion-quick)] ease-[var(--ease-out)] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:scale-[0.98]", {
	variants: {
		variant: {
			primary: "bg-accent text-accent-fg hover:bg-accent/90",
			secondary: "bg-surface text-fg shadow-[var(--shadow-border)] hover:bg-surface-hover",
			ghost: "text-muted hover:text-fg hover:bg-surface",
			danger: "text-danger hover:bg-surface"
		},
		size: {
			sm: "h-9 px-3 text-sm rounded-md",
			md: "h-11 px-4 text-sm rounded-md",
			lg: "h-12 px-5 rounded-lg",
			icon: "size-11 rounded-md",
			"icon-sm": "size-9 rounded-md"
		}
	},
	defaultVariants: {
		variant: "primary",
		size: "md"
	}
});
function Button({ className, variant, size, asChild = false, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		className: cn(buttonVariants({
			variant,
			size,
			className
		})),
		...props
	});
}
function Textarea({ className, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
		className: cn("flex min-h-28 w-full rounded-lg bg-surface px-4 py-3 text-base text-fg shadow-[var(--shadow-border)] placeholder:text-subtle transition-[box-shadow,background-color] duration-[var(--motion-quick)] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40", className),
		...props
	});
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var MAX_PROMPT = 1500;
var getAiStatus = createServerFn({ method: "GET" }).handler(createSsrRpc("f55d85520203b0ca68806b32dd775d224e89e7dbf6a1371fbfe6857a9f8e3df4"));
var generateImages = createServerFn({ method: "POST" }).validator((input) => {
	const prompt = (input.prompt ?? "").trim();
	if (!prompt) throw new Error("Write a prompt first");
	if (prompt.length > MAX_PROMPT) throw new Error("Prompt is too long");
	const n = Math.min(2, Math.max(1, Math.floor(input.n ?? 1)));
	const resolution = input.resolution === "2k" ? "2k" : "1k";
	return {
		prompt,
		aspectRatio: input.aspectRatio || "auto",
		n: resolution === "2k" ? 1 : n,
		resolution
	};
}).handler(createSsrRpc("55c2deb21b49e4832f7f885c7ea292791c409146018b4050ccb8b29acb8fe9b9"));
var editImages = createServerFn({ method: "POST" }).validator((input) => {
	const prompt = (input.prompt ?? "").trim();
	if (!prompt) throw new Error("Describe the edit first");
	if (prompt.length > MAX_PROMPT) throw new Error("Prompt is too long");
	const images = (input.images ?? []).filter((img) => img.startsWith("data:image/"));
	if (images.length < 1) throw new Error("Attach at least one image");
	if (images.length > 3) throw new Error("Use up to three reference images");
	if (images.some((img) => img.length > 18e5)) throw new Error("One of those images is too large to edit");
	return {
		prompt,
		images: images.slice(0, 3)
	};
}).handler(createSsrRpc("6e45539dfd6a0f75934cab409c879795f6a0c6d5785bc2efd6b79ae8c1dc5515"));
var ASPECTS = [
	{
		id: "auto",
		label: "Auto",
		w: 3,
		h: 2
	},
	{
		id: "1:1",
		label: "Square",
		w: 1,
		h: 1
	},
	{
		id: "4:5",
		label: "Portrait",
		w: 4,
		h: 5
	},
	{
		id: "3:2",
		label: "Photo",
		w: 3,
		h: 2
	},
	{
		id: "16:9",
		label: "Wide",
		w: 16,
		h: 9
	},
	{
		id: "9:16",
		label: "Story",
		w: 9,
		h: 16
	},
	{
		id: "4:3",
		label: "Classic",
		w: 4,
		h: 3
	}
];
var STYLES = [
	{
		id: "open",
		label: "Open",
		suffix: ""
	},
	{
		id: "photo",
		label: "Photo",
		suffix: "photographed, natural light, realistic, no watermark"
	},
	{
		id: "cinematic",
		label: "Cinematic",
		suffix: "cinematic still, motivated lighting, shallow depth of field"
	},
	{
		id: "illustration",
		label: "Illustration",
		suffix: "editorial illustration, refined line and color, no watermark"
	},
	{
		id: "product",
		label: "Product",
		suffix: "studio product photography, clean backdrop, precise lighting"
	},
	{
		id: "poster",
		label: "Poster",
		suffix: "graphic poster, sharp typography, print-ready composition"
	}
];
var GENERATE_EXAMPLES = [
	"A concert poster for a synthwave band, bold retro typography, sharp small print",
	"Ceramic mug on linen, north window light, large format product shot",
	"Quiet coastal road at blue hour, long exposure, analogue photography",
	"Isometric diagram of a mechanical watch, technical illustration"
];
var EDIT_EXAMPLES = [
	"Keep the subject. Replace the background with a marble kitchen at dawn",
	"Make it night, neon reflections, keep the pose",
	"Combine these into one scene, cinematic light",
	"Change the outfit to a black wool coat, keep the face"
];
var PHASES = [
	"Reading",
	"Rendering",
	"Finishing"
];
function GenerateView() {
	const openInDarkroom = useStudio((s) => s.openInDarkroom);
	const archivePhotograph = useStudio((s) => s.archivePhotograph);
	const imagineRefs = useStudio((s) => s.imagineRefs);
	const addImagineRef = useStudio((s) => s.addImagineRef);
	const removeImagineRef = useStudio((s) => s.removeImagineRef);
	const fileRef = (0, import_react.useRef)(null);
	const [prompt, setPrompt] = (0, import_react.useState)("");
	const [aspect, setAspect] = (0, import_react.useState)("auto");
	const [styleId, setStyleId] = (0, import_react.useState)("open");
	const [count, setCount] = (0, import_react.useState)(1);
	const [resolution, setResolution] = (0, import_react.useState)("1k");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [phase, setPhase] = (0, import_react.useState)(0);
	const [available, setAvailable] = (0, import_react.useState)(null);
	const [results, setResults] = (0, import_react.useState)([]);
	const editing = imagineRefs.length > 0;
	(0, import_react.useEffect)(() => {
		getAiStatus().then((s) => setAvailable(s.available));
	}, []);
	(0, import_react.useEffect)(() => {
		if (!busy) return;
		const id = window.setInterval(() => setPhase((p) => (p + 1) % PHASES.length), 1400);
		return () => window.clearInterval(id);
	}, [busy]);
	const fullPrompt = (0, import_react.useMemo)(() => {
		const style = STYLES.find((s) => s.id === styleId);
		const cleaned = prompt.trim();
		if (!cleaned) return "";
		if (!style?.suffix) return cleaned;
		return `${cleaned}, ${style.suffix}`;
	}, [prompt, styleId]);
	const attachFiles = async (files) => {
		const images = [...files].filter((f) => f.type.startsWith("image/"));
		for (const file of images) try {
			const source = await sourceFromBlob(file, "upload");
			if (!await addImagineRef(source.dataUrl)) {
				toast.error("Up to three reference images");
				break;
			}
		} catch {
			toast.error("Could not read that image");
		}
	};
	const run = async () => {
		if (!prompt.trim() || busy) return;
		setBusy(true);
		setPhase(0);
		try {
			const packedRefs = await Promise.all(imagineRefs.map((ref) => jpegForApi(ref.dataUrl, 1024, .82)));
			const res = editing ? await editImages({ data: {
				prompt: fullPrompt,
				images: packedRefs
			} }) : await generateImages({ data: {
				prompt: fullPrompt,
				aspectRatio: aspect,
				n: resolution === "2k" ? 1 : count,
				resolution
			} });
			if (!res.ok) {
				toast.error(res.error);
				return;
			}
			const next = [];
			for (const dataUrl of res.dataUrls) {
				const img = await loadImage(dataUrl);
				await archivePhotograph({
					dataUrl,
					width: img.naturalWidth,
					height: img.naturalHeight,
					kind: editing ? "edited" : "generated",
					prompt: prompt.trim()
				});
				next.push({
					id: crypto.randomUUID(),
					dataUrl,
					prompt: prompt.trim()
				});
			}
			setResults(next);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Imagine failed");
		} finally {
			setBusy(false);
		}
	};
	const openResult = async (dataUrl, resultPrompt) => {
		const source = await sourceFromBlob(dataUrlToBlob(dataUrl), "generated", resultPrompt);
		openInDarkroom(source);
	};
	const examples = editing ? EDIT_EXAMPLES : GENERATE_EXAMPLES;
	const lockedCount = resolution === "2k" ? 1 : count;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-2xl",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium tracking-[0.18em] text-muted uppercase",
						children: "Imagine"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-3 font-display text-4xl leading-tight tracking-tight italic sm:text-5xl",
						children: editing ? "Describe the edit." : "Describe an image."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 max-w-prose text-muted",
						children: "Same model as Grok Imagine. Generate from a prompt, or attach up to three images and edit them in plain language."
					})
				]
			}),
			available === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl bg-surface px-5 py-4 text-sm text-muted shadow-[var(--shadow-border)]",
				children: "Imagine is unavailable right now. You can still finish photographs in the darkroom."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "flex flex-col gap-5",
				onSubmit: (e) => {
					e.preventDefault();
					run();
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							imagineRefs.map((ref, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: ref.dataUrl,
									alt: `Reference ${index + 1}`,
									className: "size-20 rounded-md object-cover shadow-[var(--shadow-border)]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-label": "Remove reference",
									onClick: () => removeImagineRef(ref.id),
									className: "absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full bg-accent text-accent-fg",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
								})]
							}, ref.id)),
							imagineRefs.length < 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => fileRef.current?.click(),
								className: "flex size-20 flex-col items-center justify-center gap-1 rounded-md bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-medium tracking-wide uppercase",
									children: imagineRefs.length === 0 ? "Reference" : "Add"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: fileRef,
								type: "file",
								accept: "image/*",
								multiple: true,
								className: "hidden",
								onChange: (e) => {
									if (e.target.files) attachFiles(e.target.files);
									e.target.value = "";
								}
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						value: prompt,
						onChange: (e) => setPrompt(e.target.value),
						onKeyDown: (e) => {
							if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
								e.preventDefault();
								run();
							}
						},
						placeholder: editing ? "Keep the face. Put them on a rainy Tokyo street at night" : "A concert poster for a synthwave band, bold retro typography",
						maxLength: 800,
						className: "min-h-36"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: examples.map((example) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPrompt(example),
							className: "rounded-full bg-surface px-3 py-2 text-left text-xs text-muted shadow-[var(--shadow-border)] transition-colors duration-[var(--motion-quick)] hover:text-fg",
							children: example
						}, example))
					}),
					!editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-2 text-xs font-medium tracking-wide text-subtle uppercase",
						children: "Frame"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: ASPECTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setAspect(item.id),
							className: cn("flex h-11 items-center gap-2 rounded-md px-3 text-sm transition-colors duration-[var(--motion-quick)]", aspect === item.id ? "bg-accent text-accent-fg" : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg"),
							children: item.label
						}, item.id))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-2 text-xs font-medium tracking-wide text-subtle uppercase",
						children: "Look"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: STYLES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setStyleId(item.id),
							className: cn("h-11 rounded-md px-3 text-sm transition-colors duration-[var(--motion-quick)]", styleId === item.id ? "bg-accent text-accent-fg" : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg"),
							children: item.label
						}, item.id))
					})] }),
					!editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-medium tracking-wide text-subtle uppercase",
							children: "Variations"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-2",
							children: [1, 2].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: resolution === "2k" && n === 2,
								onClick: () => setCount(n),
								className: cn("h-11 min-w-11 rounded-md px-3 text-sm", lockedCount === n ? "bg-accent text-accent-fg" : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg"),
								children: n
							}, n))
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-medium tracking-wide text-subtle uppercase",
							children: "Resolution"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex gap-2",
							children: ["1k", "2k"].map((res) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setResolution(res);
									if (res === "2k") setCount(1);
								},
								className: cn("h-11 rounded-md px-3 text-sm uppercase", resolution === res ? "bg-accent text-accent-fg" : "bg-surface text-muted shadow-[var(--shadow-border)] hover:text-fg"),
								children: res
							}, res))
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "submit",
							size: "lg",
							disabled: busy || !prompt.trim() || available === false,
							children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "size-4" }), busy ? PHASES[phase] : editing ? "Edit" : "Generate"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-subtle",
							children: "⌘ Enter"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: cn("grid gap-3", results.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"),
				children: [results.length === 0 && busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "checkerboard relative min-h-72 overflow-hidden rounded-xl shadow-[var(--shadow-border)] lg:min-h-[28rem]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute inset-0 flex flex-col items-center justify-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-px w-40 film-shimmer" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-2xl italic",
								children: PHASES[phase]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted",
								children: "This takes a short moment."
							})
						]
					})
				}), results.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "overflow-hidden rounded-xl bg-surface shadow-[var(--shadow-border)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "checkerboard relative min-h-64",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: item.dataUrl,
							alt: item.prompt,
							className: "mx-auto max-h-[36rem] w-full object-contain"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								onClick: () => void openResult(item.dataUrl, item.prompt),
								children: "Darkroom"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								onClick: () => {
									addImagineRef(item.dataUrl).then((ok) => {
										if (!ok) toast.error("Up to three reference images");
										else toast("Using as reference");
									});
								},
								children: "Use as reference"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: () => {
									const a = document.createElement("a");
									a.href = item.dataUrl;
									a.download = "lumen-imagine.jpg";
									a.click();
								},
								children: "Download"
							})
						]
					})]
				}, item.id))]
			})
		]
	});
}
function Input({ className, type, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		type,
		className: cn("flex h-11 w-full rounded-md bg-surface px-3 text-sm text-fg shadow-[var(--shadow-border)] placeholder:text-subtle transition-[box-shadow,background-color] duration-[var(--motion-quick)] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40", className),
		...props
	});
}
function Slider({ className, value, onValueChange, min = 0, max = 100, step = 1, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Slider$1, {
		value: [value],
		onValueChange: (v) => onValueChange(v[0] ?? 0),
		min,
		max,
		step,
		className: cn("relative flex h-11 w-full touch-none items-center", className),
		...props,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderTrack, {
			className: "relative h-px w-full grow rounded-full bg-border-strong",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderRange, { className: "absolute h-full rounded-full bg-fg" })
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SliderThumb, { className: "block size-3.5 rounded-full bg-accent shadow-[var(--shadow-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" })]
	});
}
function applyAspect(next, visualAspect, imageAspect) {
	if (!visualAspect) {
		const width = clamp(next.width, .08, 1);
		const height = clamp(next.height, .08, 1);
		return {
			x: clamp(next.x, 0, 1 - width),
			y: clamp(next.y, 0, 1 - height),
			width,
			height
		};
	}
	const ratio = visualAspect / imageAspect;
	let width = clamp(next.width, .08, 1);
	let height = width / ratio;
	if (height > 1) {
		height = 1;
		width = height * ratio;
	}
	width = clamp(width, .08, 1);
	height = clamp(height, .08, 1);
	return {
		x: clamp(next.x, 0, 1 - width),
		y: clamp(next.y, 0, 1 - height),
		width,
		height
	};
}
function CropOverlay({ crop, onChange, visualAspect, width, height }) {
	const origin = (0, import_react.useRef)(null);
	const imageAspect = width / Math.max(1, height);
	const start = (handle, e) => {
		e.preventDefault();
		e.stopPropagation();
		e.currentTarget.setPointerCapture(e.pointerId);
		origin.current = {
			x: e.clientX,
			y: e.clientY,
			crop,
			handle
		};
	};
	const move = (e) => {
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
	const handles = [
		{
			id: "nw",
			style: {
				left: left - 22,
				top: top - 22,
				cursor: "nwse-resize"
			}
		},
		{
			id: "ne",
			style: {
				left: left + w - 22,
				top: top - 22,
				cursor: "nesw-resize"
			}
		},
		{
			id: "sw",
			style: {
				left: left - 22,
				top: top + h - 22,
				cursor: "nesw-resize"
			}
		},
		{
			id: "se",
			style: {
				left: left + w - 22,
				top: top + h - 22,
				cursor: "nwse-resize"
			}
		},
		{
			id: "n",
			style: {
				left: left + w / 2 - 22,
				top: top - 22,
				cursor: "ns-resize"
			}
		},
		{
			id: "s",
			style: {
				left: left + w / 2 - 22,
				top: top + h - 22,
				cursor: "ns-resize"
			}
		},
		{
			id: "w",
			style: {
				left: left - 22,
				top: top + h / 2 - 22,
				cursor: "ew-resize"
			}
		},
		{
			id: "e",
			style: {
				left: left + w - 22,
				top: top + h / 2 - 22,
				cursor: "ew-resize"
			}
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "absolute inset-0 overflow-hidden",
		onPointerMove: move,
		onPointerUp: end,
		onPointerCancel: end,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "absolute cursor-move",
			style: {
				left,
				top,
				width: w,
				height: h,
				boxShadow: "0 0 0 9999px var(--color-overlay)"
			},
			onPointerDown: (e) => start("move", e),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 border border-accent" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-y-0 left-1/3 w-px bg-accent/30" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-y-0 left-2/3 w-px bg-accent/30" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-x-0 top-1/3 h-px bg-accent/30" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-x-0 top-2/3 h-px bg-accent/30" })
			]
		}), handles.map((handle) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-label": `Crop ${handle.id}`,
			className: "absolute grid size-11 place-items-center",
			style: handle.style,
			onPointerDown: (e) => start(handle.id, e),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "block size-3.5 rounded-xs bg-accent" })
		}, handle.id))]
	});
}
function CanvasStage({ source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts, comparing, cropMode, cropAspect, onCropChange }) {
	const wrapRef = (0, import_react.useRef)(null);
	const canvasRef = (0, import_react.useRef)(null);
	const [box, setBox] = (0, import_react.useState)({
		w: 0,
		h: 0
	});
	(0, import_react.useEffect)(() => {
		let cancelled = false;
		const run = async () => {
			const mixed = comparing ? DEFAULT_ADJUSTMENTS : mixAdjustments(filterId, adjustments);
			const rendered = await renderSource(source, {
				crop: cropMode ? FULL_CROP : crop,
				rotation,
				flipH,
				flipV,
				straighten: cropMode ? 0 : straighten,
				adjustments: mixed,
				texts: comparing || cropMode ? [] : texts
			}, true);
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
			setBox({
				w: dw,
				h: dh
			});
		};
		const id = requestAnimationFrame(() => {
			run();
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
		cropMode
	]);
	(0, import_react.useEffect)(() => {
		const wrap = wrapRef.current;
		if (!wrap) return;
		const observer = new ResizeObserver(() => {
			const canvas = canvasRef.current;
			if (!canvas || !canvas.width) return;
			const fit = Math.min(wrap.clientWidth / canvas.width, wrap.clientHeight / canvas.height, 1);
			const dw = Math.max(1, Math.round(canvas.width * fit));
			const dh = Math.max(1, Math.round(canvas.height * fit));
			canvas.style.width = `${dw}px`;
			canvas.style.height = `${dh}px`;
			setBox({
				w: dw,
				h: dh
			});
		});
		observer.observe(wrap);
		return () => observer.disconnect();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: wrapRef,
		className: "checkerboard relative flex min-h-0 flex-1 items-center justify-center overflow-hidden",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative overflow-hidden",
			style: {
				width: box.w || void 0,
				height: box.h || void 0
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				ref: canvasRef,
				className: "block max-h-full max-w-full"
			}), cropMode && box.w > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CropOverlay, {
				crop,
				onChange: onCropChange,
				visualAspect: cropAspect,
				width: box.w,
				height: box.h
			})]
		})
	});
}
var CROP_ASPECTS = [
	{
		id: "free",
		label: "Free",
		value: null
	},
	{
		id: "1:1",
		label: "1:1",
		value: 1
	},
	{
		id: "4:5",
		label: "4:5",
		value: 4 / 5
	},
	{
		id: "3:2",
		label: "3:2",
		value: 3 / 2
	},
	{
		id: "16:9",
		label: "16:9",
		value: 16 / 9
	}
];
var ADJUST_GROUPS = [
	{
		title: "Light",
		keys: [
			"exposure",
			"contrast",
			"highlights",
			"shadows"
		]
	},
	{
		title: "Color",
		keys: [
			"temperature",
			"tint",
			"saturation",
			"fade"
		]
	},
	{
		title: "Atmosphere",
		keys: [
			"vignette",
			"grain",
			"grayscale"
		]
	}
];
var LABELS = {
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
	grayscale: "Mono"
};
function snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts) {
	return {
		source,
		adjustments: { ...adjustments },
		filterId,
		rotation,
		flipH,
		flipV,
		crop: { ...crop },
		texts: texts.map((t) => ({ ...t })),
		straighten
	};
}
function cropFromAspect(aspect, imageAspect) {
	const target = aspect / imageAspect;
	if (target >= 1) {
		const height = 1 / target;
		return {
			x: 0,
			y: (1 - height) / 2,
			width: 1,
			height
		};
	}
	const width = target;
	return {
		x: (1 - width) / 2,
		y: 0,
		width,
		height: 1
	};
}
function EditorView() {
	const source = useStudio((s) => s.source);
	const setSource = useStudio((s) => s.setSource);
	const archivePhotograph = useStudio((s) => s.archivePhotograph);
	const setMode = useStudio((s) => s.setMode);
	const fileRef = (0, import_react.useRef)(null);
	const [adjustments, setAdjustments] = (0, import_react.useState)(DEFAULT_ADJUSTMENTS);
	const [filterId, setFilterId] = (0, import_react.useState)("original");
	const [rotation, setRotation] = (0, import_react.useState)(0);
	const [flipH, setFlipH] = (0, import_react.useState)(false);
	const [flipV, setFlipV] = (0, import_react.useState)(false);
	const [crop, setCrop] = (0, import_react.useState)(FULL_CROP);
	const [straighten, setStraighten] = (0, import_react.useState)(0);
	const [texts, setTexts] = (0, import_react.useState)([]);
	const [panel, setPanel] = (0, import_react.useState)("adjust");
	const [cropAspect, setCropAspect] = (0, import_react.useState)("free");
	const [comparing, setComparing] = (0, import_react.useState)(false);
	const [restylePrompt, setRestylePrompt] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const past = (0, import_react.useRef)([]);
	const future = (0, import_react.useRef)([]);
	const resetFor = (0, import_react.useCallback)((next) => {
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
		past.current = [...past.current.slice(-14), snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts)];
		future.current = [];
	};
	const applySnap = (snap) => {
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
		future.current.push(snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts));
		applySnap(prev);
	};
	const redo = () => {
		const next = future.current.pop();
		if (!next || !source) return;
		past.current.push(snapshotOf(source, adjustments, filterId, rotation, flipH, flipV, crop, straighten, texts));
		applySnap(next);
	};
	(0, import_react.useEffect)(() => {
		const onKey = (e) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				if (e.shiftKey) redo();
				else undo();
			}
			if (e.key === "\\") setComparing(true);
		};
		const onUp = (e) => {
			if (e.key === "\\") setComparing(false);
		};
		window.addEventListener("keydown", onKey);
		window.addEventListener("keyup", onUp);
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("keyup", onUp);
		};
	});
	const orientedAspect = (0, import_react.useMemo)(() => {
		if (!source) return 1;
		const rotated = rotation === 90 || rotation === 270;
		return (rotated ? source.height : source.width) / (rotated ? source.width : source.height);
	}, [source, rotation]);
	const openFile = async (file) => {
		try {
			const next = await sourceFromBlob(file, "upload");
			resetFor(next);
		} catch {
			toast.error("Could not open that file");
		}
	};
	const openSample = async (src) => {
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
			const canvas = await renderSource(source, {
				crop,
				rotation,
				flipH,
				flipV,
				straighten,
				adjustments: DEFAULT_ADJUSTMENTS,
				texts: []
			}, false);
			const next = {
				id: crypto.randomUUID(),
				dataUrl: canvas.toDataURL("image/jpeg", .92),
				width: canvas.width,
				height: canvas.height,
				origin: source.origin,
				prompt: source.prompt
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
	const exportCurrent = async (kind) => {
		if (!source) return;
		setBusy(true);
		try {
			const canvas = await renderSource(source, {
				crop,
				rotation,
				flipH,
				flipV,
				straighten,
				adjustments: mixAdjustments(filterId, adjustments),
				texts
			}, false);
			if (kind === "download") downloadCanvas(canvas, "lumen-edit.jpg", "image/jpeg");
			else {
				await archivePhotograph({
					dataUrl: canvas.toDataURL("image/jpeg", .92),
					width: canvas.width,
					height: canvas.height,
					kind: "edited",
					prompt: source.prompt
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
			const packed = await jpegForApi((await renderSource(source, {
				crop,
				rotation,
				flipH,
				flipV,
				straighten,
				adjustments: mixAdjustments(filterId, adjustments),
				texts: []
			}, false)).toDataURL("image/jpeg", .86));
			const res = await editImages({ data: {
				prompt: restylePrompt.trim(),
				images: [packed]
			} });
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
	const rotate = (dir) => {
		pushHistory();
		setRotation((r) => (r + dir + 360) % 360);
		setCrop(FULL_CROP);
	};
	if (!source) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-medium tracking-[0.18em] text-muted uppercase",
					children: "Darkroom"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-3 font-display text-4xl italic tracking-tight",
					children: "Finish a photograph."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 max-w-prose text-muted",
					children: "Open a file, paste from the clipboard, or start from a sample. Grade light, crop, and restyle."
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: () => fileRef.current?.click(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-4" }), "Open file"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: () => setMode("generate"),
					children: "Generate one"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileRef,
				type: "file",
				accept: "image/*",
				className: "hidden",
				onChange: (e) => {
					const file = e.target.files?.[0];
					if (file) openFile(file);
					e.target.value = "";
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-3 text-xs font-medium tracking-wide text-subtle uppercase",
				children: "Samples"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
				children: SAMPLE_PHOTOS.map((sample) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => void openSample(sample.src),
					className: "group overflow-hidden rounded-lg bg-surface text-left shadow-[var(--shadow-border)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: sample.src,
						alt: sample.title,
						className: "aspect-[4/5] w-full object-cover transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] group-hover:scale-[1.03]"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "block px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-sm text-fg",
							children: sample.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-xs text-muted",
							children: sample.caption
						})]
					})]
				}, sample.id))
			})] })
		]
	});
	const tools = [
		{
			id: "adjust",
			label: "Adjust",
			icon: SlidersHorizontal
		},
		{
			id: "filters",
			label: "Filters",
			icon: Blend
		},
		{
			id: "crop",
			label: "Crop",
			icon: Crop
		},
		{
			id: "text",
			label: "Text",
			icon: Type
		},
		{
			id: "restyle",
			label: "Restyle",
			icon: WandSparkles
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 flex-1 flex-col lg:flex-row",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileRef,
				type: "file",
				accept: "image/*",
				className: "hidden",
				onChange: (e) => {
					const file = e.target.files?.[0];
					if (file) openFile(file);
					e.target.value = "";
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-[52vh] min-w-0 flex-1 flex-col lg:min-h-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 overflow-x-auto border-b border-border px-2 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "icon-sm",
							onClick: undo,
							"aria-label": "Undo",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "icon-sm",
							onClick: redo,
							"aria-label": "Redo",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, { className: "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							size: "sm",
							onPointerDown: () => setComparing(true),
							onPointerUp: () => setComparing(false),
							onPointerLeave: () => setComparing(false),
							children: "Compare"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ml-auto flex items-center gap-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => fileRef.current?.click(),
									children: "Replace"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "secondary",
									size: "sm",
									onClick: () => void exportCurrent("archive"),
									disabled: busy,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }), "Save"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									onClick: () => void exportCurrent("download"),
									disabled: busy,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }), "Export"]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CanvasStage, {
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
					cropMode: panel === "crop",
					cropAspect: CROP_ASPECTS.find((a) => a.id === cropAspect)?.value ?? null,
					onCropChange: setCrop
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "flex w-full flex-col border-t border-border bg-bg-raised lg:w-80 lg:border-t-0 lg:border-l",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-1 overflow-x-auto p-2",
					children: tools.map((tool) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setPanel(tool.id),
						className: cn("flex h-11 min-w-11 flex-1 flex-col items-center justify-center rounded-md px-2 text-[10px] font-medium tracking-wide uppercase", panel === tool.id ? "bg-accent text-accent-fg" : "text-muted hover:bg-surface hover:text-fg"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(tool.icon, { className: "size-4" }), tool.label]
					}, tool.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4",
					children: [
						panel === "adjust" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-6",
							children: [ADJUST_GROUPS.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mb-3 text-xs font-medium tracking-wide text-subtle uppercase",
								children: group.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-col gap-3",
								children: group.keys.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "text-fg",
											onDoubleClick: () => {
												pushHistory();
												setAdjustments((a) => ({
													...a,
													[key]: 0
												}));
											},
											children: LABELS[key]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums text-muted",
											children: adjustments[key]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
										min: -100,
										max: 100,
										value: adjustments[key],
										onValueChange: (v) => setAdjustments((a) => ({
											...a,
											[key]: v
										})),
										"aria-label": LABELS[key]
									})]
								}, key))
							})] }, group.title)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "ghost",
								onClick: () => {
									pushHistory();
									setAdjustments(DEFAULT_ADJUSTMENTS);
								},
								children: "Reset adjustments"
							})]
						}),
						panel === "filters" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-3 gap-2",
							children: FILTERS.map((filter) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									pushHistory();
									setFilterId(filter.id);
								},
								className: cn("overflow-hidden rounded-md text-left shadow-[var(--shadow-border)]", filterId === filter.id && "ring-2 ring-ring"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: source.dataUrl,
									alt: "",
									className: "aspect-[4/5] w-full object-cover",
									style: { filter: cssPreview(mixAdjustments(filter.id, DEFAULT_ADJUSTMENTS)) }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block px-2 py-1.5 text-xs text-muted",
									children: filter.name
								})]
							}, filter.id))
						}),
						panel === "crop" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: CROP_ASPECTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setCropAspect(item.id);
											if (item.value) {
												pushHistory();
												setCrop(cropFromAspect(item.value, orientedAspect));
											}
										},
										className: cn("h-11 rounded-md px-3 text-sm", cropAspect === item.id ? "bg-accent text-accent-fg" : "bg-surface text-muted shadow-[var(--shadow-border)]"),
										children: item.label
									}, item.id))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "icon",
											onClick: () => rotate(-90),
											"aria-label": "Rotate left",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "icon",
											onClick: () => rotate(90),
											"aria-label": "Rotate right",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCw, { className: "size-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "icon",
											onClick: () => {
												pushHistory();
												setFlipH((v) => !v);
											},
											"aria-label": "Flip horizontal",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipHorizontal, { className: "size-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											variant: "secondary",
											size: "icon",
											onClick: () => {
												pushHistory();
												setFlipV((v) => !v);
											},
											"aria-label": "Flip vertical",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FlipVertical, { className: "size-4" })
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "mb-0 flex items-center justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Straighten" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "tabular-nums text-muted",
											children: [straighten, "°"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
										min: -45,
										max: 45,
										value: straighten,
										onValueChange: setStraighten
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: () => void bakeGeometry(),
									disabled: busy,
									children: "Apply crop"
								})
							]
						}),
						panel === "text" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: () => {
									pushHistory();
									setTexts((current) => [...current, {
										id: crypto.randomUUID(),
										text: "Lumen",
										x: .5,
										y: .88,
										size: .07,
										color: "paper"
									}]);
								},
								children: "Add caption"
							}), texts.map((layer) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg bg-surface p-3 shadow-[var(--shadow-border)]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: layer.text,
										onChange: (e) => setTexts((all) => all.map((t) => t.id === layer.id ? {
											...t,
											text: e.target.value
										} : t))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-3 flex gap-2",
										children: [
											"paper",
											"ink",
											"dim"
										].map((color) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setTexts((all) => all.map((t) => t.id === layer.id ? {
												...t,
												color
											} : t)),
											className: cn("h-9 flex-1 rounded-md text-xs capitalize", layer.color === color ? "bg-accent text-accent-fg" : "bg-bg text-muted shadow-[var(--shadow-border)]"),
											children: color
										}, color))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "mt-2 block",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-muted",
											children: "Size"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
											min: 4,
											max: 18,
											value: Math.round(layer.size * 100),
											onValueChange: (v) => setTexts((all) => all.map((t) => t.id === layer.id ? {
												...t,
												size: v / 100
											} : t))
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										variant: "danger",
										size: "sm",
										className: "mt-2",
										onClick: () => {
											pushHistory();
											setTexts((all) => all.filter((t) => t.id !== layer.id));
										},
										children: "Remove"
									})
								]
							}, layer.id))]
						}),
						panel === "restyle" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "Describe a change. Lumen keeps the photograph and reinterprets it."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									value: restylePrompt,
									onChange: (e) => setRestylePrompt(e.target.value),
									placeholder: "Grade it like faded 1970s film, keep the subject",
									className: "min-h-28"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										"Black and white documentary print",
										"Cinematic teal shadows, warm skin",
										"Soft porcelain light, lifted blacks",
										"Turn the background into fog"
									].map((hint) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setRestylePrompt(hint),
										className: "rounded-full bg-surface px-3 py-2 text-xs text-muted shadow-[var(--shadow-border)] hover:text-fg",
										children: hint
									}, hint))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									onClick: () => void restyle(),
									disabled: busy || !restylePrompt.trim(),
									children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "size-4" }), "Restyle"]
								})
							]
						})
					]
				})]
			})
		]
	});
}
function cssPreview(adj) {
	return `brightness(${1 + adj.exposure / 100 + adj.fade / 400}) contrast(${1 + adj.contrast / 100 - adj.fade / 220}) saturate(${1 + adj.saturation / 100}) grayscale(${adj.grayscale / 100}) sepia(${Math.max(0, adj.temperature) / 280}) hue-rotate(${adj.tint * .35}deg)`;
}
function LibraryView() {
	const library = useStudio((s) => s.library);
	const loaded = useStudio((s) => s.libraryLoaded);
	const openInDarkroom = useStudio((s) => s.openInDarkroom);
	const openInImagine = useStudio((s) => s.openInImagine);
	const removeFromArchive = useStudio((s) => s.removeFromArchive);
	const setMode = useStudio((s) => s.setMode);
	const open = async (dataUrl, prompt) => {
		const source = await sourceFromBlob(dataUrlToBlob(dataUrl), "upload", prompt);
		openInDarkroom(source);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium tracking-[0.18em] text-muted uppercase",
				children: "Archive"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-3 font-display text-4xl italic tracking-tight",
				children: "Kept stills"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-muted",
				children: "Stored on this device. Nothing leaves the studio."
			})
		] }), !loaded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
			children: Array.from({ length: 8 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "aspect-[3/4] rounded-lg bg-surface" }, i))
		}) : library.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-xl bg-surface px-6 py-16 text-center shadow-[var(--shadow-border)]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-2xl italic",
					children: "Nothing filed yet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mx-auto mt-2 max-w-sm text-sm text-muted",
					children: "Generate an image or finish one in the darkroom, then save it here."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "mt-6",
					onClick: () => setMode("generate"),
					children: "Make one"
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
			children: library.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "group relative overflow-hidden rounded-lg bg-surface shadow-[var(--shadow-border)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => void open(item.dataUrl, item.prompt),
					className: "block w-full",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: item.thumbUrl,
						alt: item.prompt || "Archived photograph",
						className: "aspect-[4/5] w-full object-cover"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "truncate text-xs text-muted",
						children: item.kind === "generated" ? "Generated" : item.kind === "edited" ? "Finished" : "Upload"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-9 place-items-center text-muted hover:text-fg",
								onClick: () => {
									openInImagine(item.dataUrl).then((ok) => {
										if (!ok) toast.error("Up to three reference images");
									});
								},
								"aria-label": "Edit in Imagine",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-9 place-items-center text-muted hover:text-fg",
								onClick: () => {
									const a = document.createElement("a");
									a.href = item.dataUrl;
									a.download = `lumen-${item.id.slice(0, 6)}.jpg`;
									a.click();
								},
								"aria-label": "Download",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "grid size-9 place-items-center text-muted hover:text-danger",
								onClick: () => {
									removeFromArchive(item.id);
									toast("Removed from archive");
								},
								"aria-label": "Delete",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
							})
						]
					})]
				})]
			}, item.id))
		})]
	});
}
var NAV = [
	{
		id: "generate",
		label: "Imagine"
	},
	{
		id: "darkroom",
		label: "Darkroom"
	},
	{
		id: "archive",
		label: "Archive"
	}
];
function AppShell() {
	const mode = useStudio((s) => s.mode);
	const setMode = useStudio((s) => s.setMode);
	const openInDarkroom = useStudio((s) => s.openInDarkroom);
	const addImagineRef = useStudio((s) => s.addImagineRef);
	const refreshLibrary = useStudio((s) => s.refreshLibrary);
	(0, import_react.useEffect)(() => {
		refreshLibrary();
	}, [refreshLibrary]);
	const ingestImage = async (file) => {
		const source = await sourceFromBlob(file, "upload");
		if (mode === "generate") {
			if (!await addImagineRef(source.dataUrl)) toast.error("Up to three reference images");
			else toast("Attached as reference");
			return;
		}
		openInDarkroom(source);
		toast("Opened in the darkroom");
	};
	(0, import_react.useEffect)(() => {
		const onPaste = async (e) => {
			const item = [...e.clipboardData?.items ?? []].find((i) => i.type.startsWith("image/"));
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
	const onDrop = async (e) => {
		e.preventDefault();
		const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
		if (files.length === 0) return;
		try {
			if (mode === "generate") for (const file of files.slice(0, 3)) await ingestImage(file);
			else if (files[0]) await ingestImage(files[0]);
		} catch {
			toast.error("Could not open that image");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-dvh flex-col bg-bg",
		onDragOver: (e) => e.preventDefault(),
		onDrop,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-bg/92 px-4 py-3 backdrop-blur-sm sm:px-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aperture, {
					className: "size-5 text-fg",
					strokeWidth: 1.6
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "leading-tight",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-xl italic tracking-tight",
						children: "Lumen"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "hidden text-xs text-subtle sm:block",
						children: "Imagine studio"
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "flex rounded-lg bg-surface p-1 shadow-[var(--shadow-border)]",
				children: NAV.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setMode(item.id),
					className: cn("h-9 rounded-md px-3 text-sm font-medium transition-colors duration-[var(--motion-quick)] ease-[var(--ease-out)] sm:px-4", mode === item.id ? "bg-accent text-accent-fg" : "text-muted hover:text-fg"),
					children: item.label
				}, item.id))
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "flex min-h-0 flex-1 flex-col",
			children: [
				mode === "generate" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GenerateView, {}),
				mode === "darkroom" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorView, {}),
				mode === "archive" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LibraryView, {})
			]
		})]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {});
}
//#endregion
export { Home as component };
