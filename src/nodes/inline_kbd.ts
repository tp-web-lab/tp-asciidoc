import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a keyboard shortcut with markup for individual keys.
 * @param node The keyboard shortcut macro.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the key or key combination.
 */
export function convertInlineKbd(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
