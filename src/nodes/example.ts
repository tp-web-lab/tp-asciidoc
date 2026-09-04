import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	readBlockComponentTag,
	readRawBlockContent,
	renderComponent,
	isRawTextTag,
} from "./web-component.js";

export async function convertExample(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag) {
		const content =
			isRawTextTag(tag)
				? readRawBlockContent(node)
				: ((await node.getContent?.()) ?? "");
		return renderComponent(node, tag, content);
	}

	return convertSemanticNode("figure", node, base);
}
