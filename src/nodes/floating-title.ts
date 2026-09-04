import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

export function convertFloatingTitle(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	return convertSemanticNode("identity", node, base);
}
