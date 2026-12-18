import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a verse block and its optional caption as a figure.
 * @param node The verse block with line breaks.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the verse preserving its line structure.
 */
export function convertVerse(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("figure", node, base);
}
