import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Place description list attributes directly on the `<dl>` element.
 * @param node The description list containing terms and descriptions.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the description list and its attributes.
 */
export function convertDlist(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("dlist", node, base);
}
