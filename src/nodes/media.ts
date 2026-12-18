import { mediaOptionNames, nativeMediaHtml } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
/**
 * Use explicit HTML media settings when `tp-media=true`, otherwise convert the media block as a figure.
 * @param kind Media element to generate, either audio or video.
 * @param node The media block and its playback options.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the player or its enclosing figure.
 */
export async function convertMedia(
	kind: "audio" | "video",
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	if (node.getAttribute?.("tp-media") !== "true")
		return convertSemanticNode("figure", node, base);
	const options: Record<string, string> = {};
	for (const name of mediaOptionNames) {
		const value = node.getAttribute?.(name);
		if (value !== undefined && value !== null) options[name] = String(value);
	}
	if (!options.src) options.src = String(node.getAttribute?.("target") || "");
	if (options.src === "tp-media-sources") delete options.src;
	return nativeMediaHtml(kind, options);
}
