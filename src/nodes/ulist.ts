import { listOptionNames, nativeOptionAttributes } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render an unordered list with custom markers and item spacing.
 * @param node The unordered list with marker settings.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the bulleted items.
 */
export async function convertUlist(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	let html = await convertSemanticNode("ulist", node, base);
	const options = Object.fromEntries(
		listOptionNames.flatMap((key) => {
			const value = node.getAttribute?.(key);
			return value === undefined || value === null
				? []
				: [[key, String(value)]];
		}),
	);
	html = html.replace(/<ul\b[^>]*>/, (opening) => {
		for (const key of listOptionNames)
			opening = opening.replace(new RegExp(` ${key}="[^"]*"`, "g"), "");
		return opening;
	});
	return html.replace(/<ul\b/, `<ul${nativeOptionAttributes(options)}`);
}
