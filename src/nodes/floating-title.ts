import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode, nativeAttributes } from "./shared.js";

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
