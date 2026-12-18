import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render an index term according to the HTML5 backend’s visibility rules.
 * @param node The index entry and its visibility settings.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns Inline HTML emitted at the index entry location.
 */
export function convertInlineIndexterm(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
