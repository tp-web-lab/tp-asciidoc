import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Map the admonition kind to a `tp-callout` variant, icon and heading.
 * @param node The admonition with its type and message.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the callout and its contents.
 */
export function convertAdmonition(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("admonition", node, base);
}
