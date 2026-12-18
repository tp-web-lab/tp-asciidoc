import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render the table of contents as a navigation landmark.
 * @param node The table of contents macro.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the requested table of contents.
 */
export function convertToc(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("nav", node, base);
}
