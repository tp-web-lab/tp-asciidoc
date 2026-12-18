import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a menu path with its menu, submenu and item labels.
 * @param node The menu path macro.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the menu and selected items.
 */
export function convertInlineMenu(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
