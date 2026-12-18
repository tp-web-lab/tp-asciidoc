import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Place authored attributes on the paragraph and keep any block title outside it.
 * @param node The paragraph with its optional title and attributes.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns The paragraph HTML preceded by its title when present.
 */
export function convertParagraph(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("paragraph", node, base);
}
