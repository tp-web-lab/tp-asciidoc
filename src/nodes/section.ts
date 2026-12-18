import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a section and transfer its identifier and authored attributes to the heading.
 * @param node The section with its heading and child blocks.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns The section heading and body as HTML.
 */
export function convertSection(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("section", node, base);
}
