import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a forced line break inside running text.
 * @param node The forced line break and its preceding text.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns Inline HTML ending in a line break.
 */
export function convertInlineBreak(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
