import { convertMedia } from "./media.js";
import type { AsciidocNode, BaseConversion } from "./shared.js";

export function convertAudio(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertMedia("audio", node, base);
}
