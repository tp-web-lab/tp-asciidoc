import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import { readInlineComponentTag, renderComponent } from "./web-component.js";

export async function convertInlineQuoted(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readInlineComponentTag(node);
	if (tag) {
		return renderComponent(node, tag, node.getText?.() ?? "");
	}
	return convertSemanticNode("identity", node, base);
}
