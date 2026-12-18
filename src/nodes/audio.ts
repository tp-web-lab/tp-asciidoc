import { convertMedia } from "./media.js";
import type { AsciidocNode, BaseConversion } from "./shared.js";

/**
 * Render an audio block with optional TP sources, tracks and playback settings.
 * @param node The audio block with its source and playback attributes.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the audio player and any associated figure.
 */
export function convertAudio(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertMedia("audio", node, base);
}
