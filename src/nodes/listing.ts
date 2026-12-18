import { restoreLiteralTail } from "@tp/tp-utilities";
import type { AsciidocNode, BaseConversion } from "./shared.js";
import { convertSemanticNode } from "./shared.js";
import {
	isRawTextTag,
	readBlockComponentTag,
	renderComponent,
} from "./web-component.js";

/**
 * Render source code, using a read-only editor for numbered listings and preserving literal tails.
 * @param node The listing with source text and display options.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns HTML for the code listing or read-only editor.
 */
export async function convertListing(
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const tag = readBlockComponentTag(node);
	if (tag !== null && isRawTextTag(tag)) {
		return renderComponent(node, tag, node.getSource?.() ?? "");
	}

	const tail = node.getAttribute?.("literal-tail");
	const literal = restoreLiteralTail(
		node.getSource?.() || "",
		tail === undefined || tail === null ? undefined : String(tail),
	);
	if (
		node.getAttribute?.("linenums") != null &&
		node.getStyle?.() === "source"
	) {
		/** Encode literal source for the code editor’s value attribute. */
		const escapeHtml = (value: string) =>
			value
				.replaceAll("&", "&amp;")
				.replaceAll('"', "&quot;")
				.replaceAll("<", "&lt;")
				.replaceAll(">", "&gt;");
		const requestedStart = String(node.getAttribute?.("start", "1") ?? "1");
		const start = /^[1-9][0-9]*$/.test(requestedStart) ? requestedStart : "1";
		const language = String(
			node.getAttribute?.("language", "plaintext") ?? "plaintext",
		);
		const theme = String(node.getAttribute?.("role") ?? "")
			.split(/\s+/)
			.find((value) => ["tp-dark", "tp-light"].includes(value));
		const code = `<tp-code-editor${theme ? ` class="${theme}"` : ""} readonly line-numbers line-number-start="${start}" language="${escapeHtml(language)}" value="${escapeHtml(literal)}"></tp-code-editor>`;
		return node.hasTitle?.()
			? `<figure>${code}<figcaption>${escapeHtml(String(node.title ?? ""))}</figcaption></figure>`
			: code;
	}

	let html = await convertSemanticNode(
		node.hasTitle?.() ? "figure" : "pre",
		node,
		base,
	);
	if (tail !== undefined && tail !== null) {
		const escaped = literal
			.replaceAll("&", "&amp;")
			.replaceAll("<", "&lt;")
			.replaceAll(">", "&gt;");
		html = html.replace(
			/(<code\b[^>]*>)[\s\S]*?(<\/code>)/,
			(_all, open: string, close: string) => open + escaped + close,
		);
	}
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
