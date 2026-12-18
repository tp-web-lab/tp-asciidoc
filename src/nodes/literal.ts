import { restoreLiteralTail } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	isRawTextTag,
	readBlockComponentTag,
	renderComponent,
} from "./web-component.js";

/**
 * Render preformatted text while preserving explicitly encoded trailing whitespace.
 * @param node The literal block with its original whitespace.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns Preformatted HTML preserving the literal text.
 */
export async function convertLiteral(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag !== null && isRawTextTag(tag)) {
		return renderComponent(node, tag, node.getSource?.() ?? "");
	}

	const html = await convertSemanticNode(
		node.hasTitle?.() ? "figure" : "pre",
		node,
		base,
	);
	const tail = node.getAttribute?.("literal-tail");
	if (tail === undefined || tail === null) return html;
	const literal = restoreLiteralTail(node.getSource?.() ?? "", String(tail));
	const escaped = literal
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
	return html.replace(
		/(<pre\b[^>]*>)[\s\S]*?(<\/pre>)/,
		(_all, start: string, end: string) =>
			`${start}<code>${escaped}</code>${end}`,
	);
}
