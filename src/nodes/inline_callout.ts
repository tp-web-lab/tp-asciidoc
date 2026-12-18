import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a numbered callout marker inside a code listing.
 * @param node The callout marker in a code listing.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the numbered marker.
 */
export function convertInlineCallout(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
