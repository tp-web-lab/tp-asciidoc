import { imageOptionNames, nativeOptionAttributes } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render a block image with its figure, caption and optional image transformations.
 * @param node The block image with its target and caption settings.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the image and its optional caption.
 */
export async function convertImage(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const html = await convertSemanticNode("figure", node, base);
	const options = Object.fromEntries(
		imageOptionNames.flatMap((key) => {
			const value = node.getAttribute?.(key);
			return value === undefined || value === null
				? []
				: [[key, String(value)]];
		}),
	);
	return html.replace(/<img\b/, `<img${nativeOptionAttributes(options)}`);
}
