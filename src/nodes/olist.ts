import { listOptionNames, nativeOptionAttributes } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";

/**
 * Render an ordered list with its counter, marker and spacing settings.
 * @param node The ordered list with numbering attributes.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the numbered items.
 */
export async function convertOlist(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	let html = await convertSemanticNode("olist", node, base);
	const options = Object.fromEntries(
		listOptionNames.flatMap((key) => {
			const value = node.getAttribute?.(key);
			return value === undefined || value === null
				? []
				: [[key, String(value)]];
		}),
	);
	html = html.replace(/<ol\b[^>]*>/, (opening) => {
		for (const key of listOptionNames)
			opening = opening.replace(new RegExp(` ${key}="[^"]*"`, "g"), "");
		return opening;
	});
	return html.replace(/<ol\b/, `<ol${nativeOptionAttributes(options)}`);
}
