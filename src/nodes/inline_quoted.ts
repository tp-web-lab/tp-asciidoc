import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode, nativeAttributes } from "./shared.js";
import {
	readInlineComponentTag,
	readInlineSourceAttributes,
	renderComponent,
} from "./web-component.js";

/**
 * Render inline formatting, attributed spans and custom elements, including empty spans.
 * @param node The formatted text and its roles.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the text with its formatting or declared element.
 */
export async function convertInlineQuoted(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readInlineComponentTag(node);
	if (tag) {
		return renderComponent(node, tag, node.getText?.() ?? "");
	}
	const result = await convertSemanticNode("identity", node, base);
	if (!/^<(?:span|mark)\b/.test(result)) return result;
	const named = readInlineSourceAttributes(node, "");
	if (named.length) {
		const proxy = Object.create(node) as AsciidocNode;
		proxy.role = String(Object.fromEntries(named).role ?? "");
		proxy.id = String(Object.fromEntries(named).id ?? "");
		const values = Object.fromEntries(named);
		const empty = values["tp-empty"] === "true";
		delete values["tp-empty"];
		proxy.getAttributes = () => values;
		return `<span${nativeAttributes(proxy)}>${empty ? "" : (node.getText?.() ?? "")}</span>`;
	}
	const first = /^([a-z_:][a-z0-9_.:-]*)=(?:"([^"]*)"|'([^']*)'|(.*))$/i.exec(
		node.role ?? "",
	);
	if (first) {
		const proxy = Object.create(node) as AsciidocNode;
		proxy.role = null;
		proxy.getAttributes = () => ({
			...node.getAttributes?.(),
			[first[1] ?? ""]: first[2] ?? first[3] ?? first[4] ?? "",
		});
		return `<span${nativeAttributes(proxy)}>${node.getText?.() ?? ""}</span>`;
	}

	const attrs = nativeAttributes(node);
	if (attrs && /^<(?:span|mark)\b/.test(result))
		return result.replace(
			/^<(?:span|mark)[^>]*>([\s\S]*)<\/(?:span|mark)>$/,
			`<span${attrs}>$1</span>`,
		);
	return result;
}
