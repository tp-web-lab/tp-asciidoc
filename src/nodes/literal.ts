import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	isRawTextTag,
	readBlockComponentTag,
	renderComponent,
} from "./web-component.js";

export async function convertLiteral(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag !== null && isRawTextTag(tag)) {
		return renderComponent(node, tag, node.getSource?.() ?? "");
	}

	return convertSemanticNode(node.hasTitle?.() ? "figure" : "pre", node, base);
}
