import { imageOptionNames, nativeOptionAttributes } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

export async function convertInlineImage(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const html = await convertSemanticNode("identity", node, base);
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
