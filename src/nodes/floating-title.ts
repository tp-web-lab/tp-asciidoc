import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode, nativeAttributes } from "./shared.js";

/**
 * Render a discrete heading with its attributes without opening a new section.
 * @param node The discrete heading and its level.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns An HTML heading without a section wrapper.
 */
export async function convertFloatingTitle(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const html = await convertSemanticNode("identity", node, base);
	return html.replace(
		/<h([1-6])[^>]*>/,
		(_all, level: string) => `<h${level}${nativeAttributes(node)}>`,
	);
}
