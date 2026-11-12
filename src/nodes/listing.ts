import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	isRawTextTag,
	readBlockComponentTag,
	renderComponent,
} from "./web-component.js";

export async function convertListing(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag !== null && isRawTextTag(tag)) {
		return renderComponent(node, tag, node.getSource?.() ?? "");
	}

	let html = await convertSemanticNode(
		node.hasTitle?.() ? "figure" : "pre",
		node,
		base,
	);
	// Listings without a language still contain code and need the same controls.
	html = html.replace(
		/<pre([^>]*)>([\s\S]*?)<\/pre>/g,
		(block, attributes: string, content: string) =>
			/^<code\b/.test(content)
				? block
				: `<pre${attributes}><code>${content}</code></pre>`,
	);
	// Highlight.js replaces code markup, including semantic annotation markers.
	// Keep annotated source intact so selecting and copying can distinguish them.
	return html.includes('class="conum"')
		? html.replace(/<code class="[^"]*"/, '<code class="nohighlight"')
		: html;
}
