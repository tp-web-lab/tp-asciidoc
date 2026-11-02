export type AsciidocNode = {
	id?: string | null;
	role?: string | null;
	content?: () => Promise<string>;
	getContent?: () => Promise<string>;
	getLines?: () => string[];
	getParent?: () => AsciidocNode | null;
	getAttribute?: (name: string, fallback?: string) => unknown;
	getAttributes?: () => Record<string, unknown>;
	getStyle?: () => string | null;
	getSource?: () => string;
	getText?: () => string;
	hasTitle?: () => boolean;
	title?: string;
};

export type BaseConversion = () => Promise<string>;

function replaceOuterDiv(html: string, tag: string): string {
	const match = html.match(/^<div([^>]*)>([\s\S]*)<\/div>$/);
	if (!match) return html;

	return `<${tag}${match[1]}>${match[2]}</${tag}>`;
}

function unwrapClassedDiv(html: string, className: string): string {
	const expression = new RegExp(
		`<div class="${className}">\\n?([\\s\\S]*?)\\n?<\\/div>`,
		"g",
	);

	return html.replace(expression, "$1");
}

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

export function normalizeEmbeddedStylesheet(html: string): string {
	return html
		.replace(
			/-webkit-appearance:button;(?!appearance:button;)/g,
			"-webkit-appearance:button;appearance:button;",
		)
		.replace(/\*zoom:1;/g, "zoom:1;");
}

function semanticDocument(html: string): string {
	return normalizeEmbeddedStylesheet(html)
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
		.replace(/<\/div>(?=\n<\/body>)/g, "</footer>")
		.replace(/<div id="toc"([^>]*)>/g, '<nav id="toc"$1>')
		.replace(/<\/div>(?=\n(?:<main|<section|<h|<ul))/g, "</nav>");
}

function escapeAttribute(value: string): string {
	return value
		.replace(/&(?!(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);)/gi, "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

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
	const attributes = [
		node.id ? `id="${escapeAttribute(node.id)}"` : "",
		node.role ? `class="${escapeAttribute(node.role)}"` : "",
		cssStyle ? `style="${escapeAttribute(cssStyle)}"` : "",
	]
		.filter(Boolean)
		.join(" ");
	const title =
		node.hasTitle?.() && node.title
			? `<p class="title">${node.title}</p>\n`
			: "";

	return `${title}<p${attributes ? ` ${attributes}` : ""}>${paragraph[1]}</p>`;
}

function semanticAdmonition(html: string): string {
	const aside = replaceOuterDiv(html, "aside");
	const table = aside.match(
		/^<aside([^>]*)>\n<table>\n<tr>\n<td class="icon">\n<div class="title">([\s\S]*?)<\/div>\n<\/td>\n<td class="content">\n([\s\S]*?)\n<\/td>\n<\/tr>\n<\/table>\n?<\/aside>$/,
	);
	if (!table) return aside;
	const [, attributes = "", title = "", rawContent = ""] = table;

	const content = rawContent.trim();
	const semanticContent =
		/^<(?:address|article|aside|blockquote|dl|figure|h[1-6]|hr|ol|p|pre|section|table|ul)\b/.test(
			content,
		)
			? content
			: `<p>${content}</p>`;

	return `<aside${attributes}>\n<header class="title">${title}</header>\n${semanticContent}\n</aside>`;
}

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
			return semanticAdmonition(html);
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
			return unwrapClassedDiv(replaceOuterDiv(html, "section"), "sectionbody");
		case "aside":
			return unwrapClassedDiv(
				replaceOuterDiv(html, "aside"),
				"content",
			).replace(
				/<div class="title">([\s\S]*?)<\/div>/g,
				'<header class="title">$1</header>',
			);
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
