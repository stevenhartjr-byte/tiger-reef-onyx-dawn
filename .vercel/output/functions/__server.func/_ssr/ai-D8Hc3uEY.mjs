import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ai-D8Hc3uEY.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var MODEL = "grok-imagine-image-2.0";
var MAX_PROMPT = 1500;
var inFlight = 0;
async function toDataUrl(item) {
	if (item.b64_json) return `data:image/jpeg;base64,${item.b64_json.replace(/^data:image\/[a-zA-Z+]+;base64,/, "")}`;
	if (item.url) {
		const res = await fetch(item.url);
		if (!res.ok) throw new Error("Could not retrieve the image");
		const buf = Buffer.from(await res.arrayBuffer());
		return `data:${res.headers.get("content-type") || "image/jpeg"};base64,${buf.toString("base64")}`;
	}
	throw new Error("The studio returned an empty frame");
}
function requireKey() {
	const apiKey = process.env.XAI_API_KEY;
	if (!apiKey) return {
		ok: false,
		error: "Imagine is unavailable right now."
	};
	return apiKey;
}
function busy() {
	return {
		ok: false,
		error: "The studio is busy. Try again in a moment."
	};
}
var getAiStatus_createServerFn_handler = createServerRpc({
	id: "f55d85520203b0ca68806b32dd775d224e89e7dbf6a1371fbfe6857a9f8e3df4",
	name: "getAiStatus",
	filename: "src/lib/ai.ts"
}, (opts) => getAiStatus.__executeServer(opts));
var getAiStatus = createServerFn({ method: "GET" }).handler(getAiStatus_createServerFn_handler, async () => {
	return { available: Boolean(process.env.XAI_API_KEY) };
});
var generateImages_createServerFn_handler = createServerRpc({
	id: "55c2deb21b49e4832f7f885c7ea292791c409146018b4050ccb8b29acb8fe9b9",
	name: "generateImages",
	filename: "src/lib/ai.ts"
}, (opts) => generateImages.__executeServer(opts));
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
}).handler(generateImages_createServerFn_handler, async ({ data }) => {
	const key = requireKey();
	if (typeof key !== "string") return key;
	if (inFlight >= 2) return busy();
	inFlight += 1;
	try {
		const res = await fetch("https://api.x.ai/v1/images/generations", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${key}`
			},
			body: JSON.stringify({
				model: MODEL,
				prompt: data.prompt,
				n: data.n,
				aspect_ratio: data.aspectRatio,
				resolution: data.resolution,
				quality: "medium",
				response_format: "b64_json"
			})
		});
		if (!res.ok) {
			if (res.status === 400) return {
				ok: false,
				error: "That prompt could not be used. Try a different description."
			};
			return {
				ok: false,
				error: `Generation failed (${res.status})`
			};
		}
		const items = (await res.json()).data ?? [];
		if (items.length === 0) return {
			ok: false,
			error: "No image came back. Try again."
		};
		return {
			ok: true,
			dataUrls: await Promise.all(items.map((item) => toDataUrl(item)))
		};
	} catch {
		return {
			ok: false,
			error: "Generation failed. Try again."
		};
	} finally {
		inFlight -= 1;
	}
});
var editImages_createServerFn_handler = createServerRpc({
	id: "6e45539dfd6a0f75934cab409c879795f6a0c6d5785bc2efd6b79ae8c1dc5515",
	name: "editImages",
	filename: "src/lib/ai.ts"
}, (opts) => editImages.__executeServer(opts));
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
}).handler(editImages_createServerFn_handler, async ({ data }) => {
	const key = requireKey();
	if (typeof key !== "string") return key;
	if (inFlight >= 2) return busy();
	inFlight += 1;
	try {
		const refs = data.images.map((url) => ({
			url,
			type: "image_url"
		}));
		const payload = {
			model: MODEL,
			prompt: data.prompt,
			image: refs[0],
			response_format: "b64_json"
		};
		if (refs.length > 1) payload.images = refs;
		const res = await fetch("https://api.x.ai/v1/images/edits", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${key}`
			},
			body: JSON.stringify(payload)
		});
		if (!res.ok) {
			if (res.status === 400) return {
				ok: false,
				error: "That edit could not be applied. Try a different instruction."
			};
			return {
				ok: false,
				error: `Edit failed (${res.status})`
			};
		}
		const body = await res.json();
		const items = body.data ?? (body.url ? [{ url: body.url }] : []);
		if (items.length === 0) return {
			ok: false,
			error: "No image came back. Try again."
		};
		return {
			ok: true,
			dataUrls: await Promise.all(items.map((item) => toDataUrl(item)))
		};
	} catch {
		return {
			ok: false,
			error: "Edit failed. Try again."
		};
	} finally {
		inFlight -= 1;
	}
});
//#endregion
export { editImages_createServerFn_handler, generateImages_createServerFn_handler, getAiStatus_createServerFn_handler };
