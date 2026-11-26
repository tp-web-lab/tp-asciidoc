import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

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
