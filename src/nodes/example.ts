import { applyNativeContainers, nativeFigureHtml } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	isRawTextTag,
	readBlockComponentTag,
	readRawBlockContent,
	renderComponent,
} from "./web-component.js";

/**
 * Render a figure, media container or custom element according to the example block attributes.
 * @param node The example block and its element declaration.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the example or the element selected by its attributes.
 */
export async function convertExample(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const media = node.getAttribute?.("media-container");
	if (media)
		return applyNativeContainers(
			`<blockquote media-container="${media}">${(await node.getContent?.()) ?? ""}</blockquote>`,
		);
	const layout = node.getAttribute?.("figure-layout");
	if (layout) {
		const content = ((await node.getContent?.()) ?? "").replace(
			/<figure class="imageblock">\s*(<img\b[^>]*>)\s*<\/figure>/g,
			"$1",
		);
		return nativeFigureHtml(content, String(layout));
	}
	const tag = readBlockComponentTag(node);
	if (tag) {
		const content = isRawTextTag(tag)
			? readRawBlockContent(node)
			: ((await node.getContent?.()) ?? "");
		return renderComponent(node, tag, content);
	}

	return convertSemanticNode("figure", node, base);
}
