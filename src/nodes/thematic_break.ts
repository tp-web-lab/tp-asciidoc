import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a thematic break using the HTML5 horizontal rule.
 * @param node The thematic break.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns An HTML horizontal rule.
 */
export function convertThematicBreak(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
