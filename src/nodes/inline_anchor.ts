import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a link, anchor or cross-reference using Asciidoctor’s resolved target.
 * @param node The anchor, link or cross-reference.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the anchor or resolved reference.
 */
export function convertInlineAnchor(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
