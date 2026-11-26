import { convertMedia } from "./media.js";
import type { AsciidocNode, BaseConversion } from "./shared.js";

export function convertVideo(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertMedia("video", node, base);
}
