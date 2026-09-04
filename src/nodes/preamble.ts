import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

export function convertPreamble(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("section", node, base);
}
