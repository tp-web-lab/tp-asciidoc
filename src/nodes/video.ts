import { convertMedia } from "./media.js";
import type { AsciidocNode, BaseConversion } from "./shared.js";

/**
 * Render video with optional TP playback settings, alternate sources and subtitle tracks.
 * @param node The video block with its source and playback attributes.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the video player and any associated figure.
 */
export function convertVideo(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertMedia("video", node, base);
}
