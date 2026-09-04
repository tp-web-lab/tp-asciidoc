import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

export function convertParagraph(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("paragraph", node, base);
}
