import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Build the nested section links used by the table of contents.
 * @param node The document or section whose children form the outline.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns Nested HTML links to the sections in the outline.
 */
export function convertOutline(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
