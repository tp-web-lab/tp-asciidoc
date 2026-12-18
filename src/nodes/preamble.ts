import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render the content before the first section as a semantic section.
 * @param node The content preceding the first section.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the introductory content.
 */
export function convertPreamble(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("section", node, base);
}
