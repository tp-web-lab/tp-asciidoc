import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render an inline footnote reference and its link to the note.
 * @param node The footnote definition or reference.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the inline footnote marker.
 */
export function convertInlineFootnote(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
