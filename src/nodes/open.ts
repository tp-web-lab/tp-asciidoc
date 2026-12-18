import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	readBlockComponentTag,
	readRawBlockContent,
	renderComponent,
	isRawTextTag,
} from "./web-component.js";

/**
 * Render an open block according to its element declaration, preserving raw text where required.
 * @param node The open block with its optional element declaration.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the declared element or the block contents.
 */
export async function convertOpen(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag) {
		const content = isRawTextTag(tag)
			? readRawBlockContent(node)
			: ((await node.getContent?.()) ?? "");
		return renderComponent(node, tag, content);
	}

	return convertSemanticNode("section", node, base);
}
