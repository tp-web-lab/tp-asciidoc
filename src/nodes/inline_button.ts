import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render the label of an AsciiDoc button macro using the HTML5 backend.
 * @param node The button macro and its label.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns Inline HTML for the button label.
 */
export function convertInlineButton(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
