import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Represent an explicit page break as a horizontal rule with the `page-break` class.
 * @param node The explicit page break.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns An HTML rule marked for pagination.
 */
export function convertPageBreak(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("pageBreak", node, base);
}
