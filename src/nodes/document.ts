import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a standalone document with header, navigation, main content and footer landmarks.
 * @param node The document root.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns A standalone HTML document with semantic landmarks.
 */
export function convertDocument(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("document", node, base);
}
