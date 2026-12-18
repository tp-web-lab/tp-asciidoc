import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Wrap a display math block and its optional caption in a figure.
 * @param node The display math block and its notation.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the displayed formula and optional caption.
 */
export function convertStem(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("figure", node, base);
}
