import { collectHtmlAttributes } from "./web-component.js";

/**
 * Structural view of an Asciidoctor block or inline node used by the HTML converter.
 * Members are optional because each node kind exposes a different subset.
 */
export type AsciidocNode = {
	/** Anchor identifier assigned to the node, if any. */
	id?: string | null;
	/** AsciiDoc role declaration used for CSS classes and inline element names. */
	role?: string | null;
	/**
	 * Resolve the body through the node’s asynchronous content callback.
	 * @returns The asynchronously resolved body of the node.
	 */
	content?: () => Promise<string>;
	/**
	 * Convert the child content to HTML.
	 * @returns HTML produced by converting the child content.
	 */
	getContent?: () => Promise<string>;
	/**
	 * Read the original block as individual source lines.
	 * @returns The original source lines in document order.
	 */
	getLines?: () => string[];
	/**
	 * Return the enclosing node, or `null` at the root.
	 * @returns The enclosing node, or `null` for the root.
	 */
	getParent?: () => AsciidocNode | null;
	/**
	 * Look up a named attribute with an optional fallback value.
	 * @param name Name of the AsciiDoc attribute.
	 * @param fallback Value to use if the attribute is missing.
	 * @returns The attribute value or the supplied fallback.
	 */
	getAttribute?: (name: string, fallback?: string) => unknown;
	/**
	 * Read the node’s attribute map.
	 * @returns The attribute map keyed by attribute name.
	 */
	getAttributes?: () => Record<string, unknown>;
	/**
	 * Read the block style or declared element name.
	 * @returns The block style or element name, or `null` if absent.
	 */
	getStyle?: () => string | null;
	/**
	 * Return the source text before conversion.
	 * @returns The unconverted AsciiDoc source.
	 */
	getSource?: () => string;
	/**
	 * Return the text of an inline node.
	 * @returns The inline text of this node.
	 */
	getText?: () => string;
	/**
	 * Check whether the author supplied a title.
	 * @returns Whether a title is present.
	 */
	hasTitle?: () => boolean;
	/** Title used for headings and captions. */
	title?: string;
};

/**
 * Deferred call to the original HTML5 converter for the current node.
 * @returns The HTML produced by the original converter for this node.
 */
export type BaseConversion = () => Promise<string>;

/** Change the outer div to a semantic tag while keeping its attributes and body. */
function replaceOuterDiv(html: string, tag: string): string {
	const match = html.match(/^<div([^>]*)>([\s\S]*)<\/div>$/);
	if (!match) return html;

	return `<${tag}${match[1]}>${match[2]}</${tag}>`;
}

/** Remove wrappers of the requested class while preserving their contents. */
function unwrapClassedDiv(html: string, className: string): string {
	const expression = new RegExp(
		`<div class="${className}">\\n?([\\s\\S]*?)\\n?<\\/div>`,
		"g",
	);

	return html.replace(expression, "$1");
}

/** Carry non-class wrapper attributes onto the list and preserve its title. */
function moveContainerAttributesTo(
	html: string,
	element: "ul" | "ol" | "dl",
): string {
	const outer = html.match(/^<div([^>]*)>\n?([\s\S]*)\n?<\/div>$/);
	if (!outer) return html;
	const [, rawAttributes = "", rawBody = ""] = outer;

	const attributes = rawAttributes.replace(/\sclass="[^"]*"/, "").trim();
	const attributeText = attributes ? ` ${attributes}` : "";
	const body = rawBody
		.replace(
			new RegExp(`<${element}([^>]*)>`),
			`<${element}$1${attributeText}>`,
		)
		.replace(
			/<div class="title">([\s\S]*?)<\/div>\n?/,
			'<p class="title">$1</p>\n',
		);

	return body.trimEnd();
}

/**
 * Normalize legacy appearance and zoom declarations in embedded Asciidoctor CSS.
 * @param html Converted HTML containing embedded styles.
 * @returns HTML with normalized CSS declarations.
 */
export function normalizeEmbeddedStylesheet(html: string): string {
	return html
		.replace(
			/-webkit-appearance:button;(?!appearance:button;)/g,
			"-webkit-appearance:button;appearance:button;",
		)
		.replace(/\*zoom:1;/g, "zoom:1;");
}

/** Replace document wrappers with HTML landmarks and normalize embedded CSS. */
function semanticDocument(html: string): string {
	return normalizeEmbeddedStylesheet(html)
		.replace(
			/<div id="toc"([^>]*)>([\s\S]*?<\/ul>)\s*<\/div>/g,
			'<nav id="toc"$1>$2</nav>',
		)
		.replace(/<div id="header"([^>]*)>/g, "<header$1>")
		.replace(/<\/div>(?=\n<div id="content")/g, "</header>")
		.replace(/<div id="content"([^>]*)>/g, "<main$1>")
		.replace(
			/<\/div>(?=\n<div id="footnotes"|\n<div id="footer"|\n<\/body>)/g,
			"</main>",
		)
		.replace(/<div id="footnotes"([^>]*)>/g, '<section id="footnotes"$1>')
		.replace(/<\/div>(?=\n<div id="footer"|\n<\/body>)/g, "</section>")
		.replace(/<div id="footer"([^>]*)>/g, "<footer$1>")
		.replace(/<\/div>(?=\n<\/body>)/g, "</footer>");
}

/** Escape an HTML attribute value without double-encoding existing entities. */
function escapeAttribute(value: string): string {
	return value
		.replace(/&(?!(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);)/gi, "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/**
 * Attributes explicitly authored on a native block belong to its semantic element.
 * @param node Block whose attributes will be placed on the native element.
 * @returns Escaped attributes with leading spaces, or an empty string.
 */
export function nativeAttributes(node: AsciidocNode): string {
	return collectHtmlAttributes(node, [], false)
		.filter(([name]) => !["subs", "hardbreaks", "nowrap"].includes(name))
		.map(([name, value]) =>
			value === null ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`,
		)
		.join("");
}

/** Rebuild the paragraph with the author’s attributes and optional title. */
function semanticParagraph(node: AsciidocNode, html: string): string {
	const paragraph = html.match(/<p>([\s\S]*?)<\/p>/);
	if (!paragraph) return html;

	// AsciiDoc also stores named block styles (such as "normal") in this attribute.
	const style = node.getAttributes?.().style;
	const cssStyle =
		typeof style === "string" &&
		/(?:^|;)\s*(?:--[\w-]+|[a-z][\w-]*)\s*:/i.test(style)
			? style
			: "";
	const authorAttributes = collectHtmlAttributes(node, [], false).filter(
		([name]) => !["subs", "hardbreaks", "nowrap"].includes(name),
	);
	if (cssStyle) authorAttributes.push(["style", cssStyle]);
	const attributes = authorAttributes
		.map(([name, value]) =>
			value === null ? name : `${name}="${escapeAttribute(value)}"`,
		)
		.join(" ");
	const title =
		node.hasTitle?.() && node.title
			? `<p class="title">${node.title}</p>\n`
			: "";

	return `${title}<p${attributes ? ` ${attributes}` : ""}>${paragraph[1]}</p>`;
}

/** Extract the label and content of an admonition table for a TP callout. */
function semanticAdmonition(node: AsciidocNode, html: string): string {
	const table = html.match(
		/^<div([^>]*)>\n<table>\n<tr>\n<td class="icon">[\s\S]*?<\/td>\n<td class="content">\n([\s\S]*)\n<\/td>\n<\/tr>\n<\/table>\n?<\/div>$/,
	);
	if (!table) return html;
	const [, attributes = "", rawContent = ""] = table;
	const name = String(node.getAttribute?.("name") ?? "note").toLowerCase();
	const variants: Record<string, string> = {
		note: "info",
		tip: "success",
		important: "brand",
		warning: "warning",
		caution: "danger",
	};
	const icons: Record<string, string> = {
		note: "info",
		tip: "lightbulb-outline",
		important: "information",
		warning: "warning",
		caution: "dangerous",
	};
	const caption = String(node.getAttribute?.("textlabel") ?? name);
	const content = rawContent
		.trim()
		.replace(
			/^<div class="title">([\s\S]*?)<\/div>/,
			'<p class="title">$1</p>',
		);
	const semanticContent =
		/^<(?:address|article|aside|blockquote|div|dl|figure|h[1-6]|hr|ol|p|pre|section|table|ul|tp-[\w-]+)\b/.test(
			content,
		)
			? content
			: `<p>${content}</p>`;

	return `<tp-callout${attributes} variant="${variants[name] ?? "neutral"}" heading="${escapeAttribute(caption)}" icon="${icons[name] ?? "info"}">\n${semanticContent}\n</tp-callout>`;
}

/** Unwrap an untitled literal/listing, retaining its anchor and role on the pre. */
function semanticPre(html: string): string {
	const outer = html.match(/^<div([^>]*)>\n?([\s\S]*)\n?<\/div>$/);
	if (!outer) return html;
	const [, attributes = "", body = ""] = outer;
	const roles = (attributes.match(/\sclass="([^"]*)"/)?.[1] ?? "")
		.split(/\s+/)
		.filter(
			(name) => name && name !== "literalblock" && name !== "listingblock",
		);
	const extra = attributes.replace(/\sclass="[^"]*"/, "");
	return unwrapClassedDiv(body, "content")
		.trim()
		.replace(/^<pre([^>]*)>/, (_, preAttributes: string) => {
			const classes = preAttributes.match(/\sclass="([^"]*)"/)?.[1];
			const merged = [
				...new Set([...(classes ? classes.split(/\s+/) : []), ...roles]),
			].join(" ");
			return `<pre${preAttributes.replace(/\sclass="[^"]*"/, "")}${extra}${merged ? ` class="${merged}"` : ""}>`;
		});
}

/**
 * Transform the HTML5 backend output for the requested node kind. Unhandled kinds pass through unchanged.
 * @param kind Semantic transformation to apply to the backend markup.
 * @param node The node providing the content and attributes.
 * @param base Callback that renders this node with the original HTML5 converter.
 * @returns The transformed HTML, or the original markup for an unhandled kind.
 */
export async function convertSemanticNode(
	kind: string,
	node: AsciidocNode,
	base: BaseConversion,
): Promise<string> {
	const html = await base();

	switch (kind) {
		case "document":
			return semanticDocument(html);
		case "paragraph":
			return semanticParagraph(node, html);
		case "admonition":
			return semanticAdmonition(node, html);
		case "pageBreak":
			return html.replace(
				/^<div class="page-break"><\/div>$/,
				'<hr class="page-break">',
			);
		case "ulist":
			return moveContainerAttributesTo(html, "ul");
		case "olist":
		case "colist":
			return moveContainerAttributesTo(html, "ol");
		case "dlist":
			return moveContainerAttributesTo(html, "dl");
		case "section":
			return unwrapClassedDiv(replaceOuterDiv(html, "section"), "sectionbody")
				.replace(/^<section class="(sect[1-6])[^"]*">/, '<section class="$1">')
				.replace(
					/<h([1-6])([^>]*)>/,
					(_all, level: string, existing: string) => {
						const attrs = nativeAttributes(node);
						const retained = existing.replace(/\s(?:id|class)="[^"]*"/g, "");
						return `<h${level}${attrs}${retained}>`;
					},
				);
		case "aside":
			return unwrapClassedDiv(
				replaceOuterDiv(html, "aside"),
				"content",
			).replace(
				/<div class="title">([\s\S]*?)<\/div>/g,
				'<header class="title">$1</header>',
			);
		case "pre":
			return semanticPre(html);
		case "figure":
			return unwrapClassedDiv(
				replaceOuterDiv(html, "figure"),
				"content",
			).replace(
				/<div class="title">([\s\S]*?)<\/div>/g,
				"<figcaption>$1</figcaption>",
			);
		case "blockquote":
			return replaceOuterDiv(html, "figure")
				.replace(/<blockquote>/, `<blockquote${nativeAttributes(node)}>`)
				.replace(
					/<div class="title">([\s\S]*?)<\/div>/g,
					"<figcaption>$1</figcaption>",
				)
				.replace(
					/<div class="attribution">([\s\S]*?)<\/div>/g,
					'<figcaption class="attribution">$1</figcaption>',
				);
		case "nav":
			return replaceOuterDiv(html, "nav").replace(
				/<div([^>]*) class="title">([\s\S]*?)<\/div>/,
				'<header$1 class="title">$2</header>',
			);
		default:
			return html;
	}
}
