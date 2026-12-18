import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a block quotation and retain a figure for its title or attribution when present.
 * @param node The quotation with optional attribution.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the quotation and any attribution.
 */
export async function convertQuote(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const html = await convertSemanticNode("blockquote", node, base);
	if (
		!node.hasTitle?.() &&
		!node.getAttribute?.("attribution") &&
		!node.getAttribute?.("citetitle")
	)
		return html.replace(
			/^\s*<figure[^>]*>\s*(<blockquote[\s\S]*<\/blockquote>)\s*<\/figure>\s*$/,
			"$1",
		);
	return html;
}
