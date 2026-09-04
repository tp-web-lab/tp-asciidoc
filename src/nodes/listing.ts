import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import { isRawTextTag, readBlockComponentTag, renderComponent } from "./web-component.js";

export async function convertListing(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag !== null && isRawTextTag(tag)) {
		return renderComponent(node, tag, node.getSource?.() ?? "");
	}

	return convertSemanticNode("figure", node, base);
}
