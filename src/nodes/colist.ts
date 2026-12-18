import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render the explanations for numbered code callouts as an ordered list.
 * @param node The callout list linked to numbered code annotations.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns An ordered HTML list of callout explanations.
 */
export function convertColist(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("colist", node, base);
}
