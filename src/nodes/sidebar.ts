import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a sidebar as an aside with an optional header.
 * @param node The sidebar with its optional title.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the aside and its contents.
 */
export function convertSidebar(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("aside", node, base);
}
