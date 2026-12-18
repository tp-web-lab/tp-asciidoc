import type { AsciidocNode } from "./shared.js";

/** HTML attribute name and value. A null value denotes a boolean attribute. */
type HtmlAttribute = [name: string, value: string | null];

const INLINE_TAGS = new Set([
	"a",
	"abbr",
	"audio",
	"b",
	"bdi",
	"bdo",
	"br",
	"button",
	"canvas",
	"cite",
	"code",
	"data",
	"datalist",
	"del",
	"dfn",
	"em",
	"embed",
	"i",
	"iframe",
	"img",
	"input",
	"ins",
	"kbd",
	"label",
	"map",
	"mark",
	"meter",
	"noscript",
	"object",
	"option",
	"output",
	"picture",
	"progress",
	"q",
	"rp",
	"rt",
	"ruby",
	"s",
	"samp",
	"select",
	"slot",
	"small",
	"source",
	"span",
	"strong",
	"sub",
	"sup",
	"svg",
	"template",
	"textarea",
	"time",
	"track",
	"u",
	"var",
	"video",
	"wbr",
]);

const RAW_TEXT_TAGS = new Set(["script", "style", "textarea", "template"]);

/**
 * Check whether the element body must bypass AsciiDoc conversion.
 * @param tag HTML element name to check.
 * @returns Whether the block body must bypass AsciiDoc substitutions.
 */
export function isRawTextTag(tag: string): boolean {
	return RAW_TEXT_TAGS.has(tag);
}

/**
 * Resolve the block style to an HTML tag, using a div for an unstyled open block.
 * @param node Block whose style specifies the element.
 * @returns The declared block element name, or `null` if none is recognized.
 */
export function readBlockComponentTag(node: AsciidocNode): string | null {
	const style = readString(node.getStyle?.() ?? node.getAttribute?.("style"));
	if (!style || style === "open") return "div";
	return isValidTagName(style) ? style : null;
}

/**
 * Recognize an inline HTML tag or custom element in a role declaration.
 * @param node Inline node whose roles may declare an element.
 * @returns The inline element name, or `null` if none is recognized.
 */
export function readInlineComponentTag(node: AsciidocNode): string | null {
	const declaration = readString(node.role);
	// Asciidoctor removes the leading dot from CSS roles. Keep explicit
	// [.role] spans distinct from our [tag] component shorthand.
	const source = node.getParent?.()?.getSource?.() ?? "";
	const text = node.getText?.() ?? "";
	if (source.includes(`[.${declaration}]#${text}#`)) return null;
	const tag = declaration.match(/^[^.%#]+/)?.[0]?.toLowerCase() ?? "";
	return isValidTagName(tag) && (INLINE_TAGS.has(tag) || tag.includes("-"))
		? tag
		: null;
}

/**
 * Serialize the element and its attributes, handling void tags and redundant paragraph wrappers.
 * @param node Node supplying element attributes.
 * @param tag Element name to emit.
 * @param content Inner markup or raw element text.
 * @returns Serialized HTML for the element, omitting the end tag for void elements.
 */
export function renderComponent(
	node: AsciidocNode,
	tag: string,
	content: string,
): string {
	const declaration = readString(node.role);
	const classes = declaration
		.split(".")
		.slice(1)
		.flatMap((part) => part.split(/[%#]/, 1))
		.filter(Boolean);
	const allAttributes = collectHtmlAttributes(node, classes);
	if (
		allAttributes.some(
			([name, value]) => name === "tp-empty" && String(value) === "true",
		)
	)
		content = "";
	const attributes = allAttributes.filter(([name]) => name !== "tp-empty");
	const renderedAttributes = attributes
		.map(([name, value]) =>
			value === null ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`,
		)
		.join("");

	if (/^h[1-6]$/.test(tag))
		content = content.replace(/<\/?p(?:\s[^>]*)?>/g, "");
	// Inline options in a select block are grouped into paragraphs by Asciidoctor.
	if (tag === "select") content = content.replace(/<\/?p>/g, "");
	if (tag === "p") {
		const paragraph = /^\s*<p>([\s\S]*)<\/p>\s*$/.exec(content);
		// A block directive renders its inline body through a paragraph node.
		// Keep the author's attributes on that paragraph, without nesting p tags.
		if (paragraph && !/<\/?p(?:\s|>)/.test(paragraph[1] ?? ""))
			content = paragraph[1] ?? "";
	}
	if (isVoidTag(tag)) return `<${tag}${renderedAttributes}>`;
	return `<${tag}${renderedAttributes}>${content}</${tag}>`;
}

/**
 * Read unprocessed block text from the source or its constituent lines.
 * @param node Block providing the source text or lines.
 * @returns Original text before AsciiDoc substitutions.
 */
export function readRawBlockContent(node: AsciidocNode): string {
	return node.getSource?.() ?? node.getLines?.().join("\n") ?? "";
}

/**
 * Combine identifiers, roles, boolean options and named attributes for HTML output.
 * @param node Node supplying identifiers, roles and named attributes.
 * @param declarationClasses CSS classes from the element declaration.
 * @param inlineDeclarations Whether to interpret inline element declarations.
 * @returns Attribute pairs with a null value for boolean attributes.
 */
export function collectHtmlAttributes(
	node: AsciidocNode,
	declarationClasses: string[] = [],
	inlineDeclarations = true,
): HtmlAttribute[] {
	const attributes = node.getAttributes?.() ?? {};
	const output: HtmlAttribute[] = [];
	const role = readString(node.role);
	const roleIsDeclaration =
		inlineDeclarations &&
		!readString(node.getStyle?.()) &&
		readInlineComponentTag(node) !== null;
	const id =
		readString(node.id ?? node.getAttribute?.("id")) ||
		(role.match(/#([a-z0-9_-]+)/i)?.[1] ?? "");
	const declarationOptions = [...role.matchAll(/%([a-z0-9_-]+)/gi)].map(
		(match) => match[1] ?? "",
	);
	const roleClasses = roleIsDeclaration
		? role
				.split(".")
				.slice(1)
				.map((value) => value.split(/[%#]/, 1)[0] ?? "")
				.filter(Boolean)
		: role.split(/\s+/).filter(Boolean);
	const classes = [...new Set([...declarationClasses, ...roleClasses])];

	if (id) output.push(["id", id]);
	if (classes.length > 0) output.push(["class", classes.join(" ")]);
	for (const option of declarationOptions) output.push([option, null]);
	if (roleIsDeclaration) {
		output.push(
			...readInlineSourceAttributes(node, readInlineComponentTag(node) ?? ""),
		);
	}

	for (const [name, value] of Object.entries(attributes)) {
		if (name.endsWith("-option")) {
			output.push([name.slice(0, -7), null]);
			continue;
		}
		if (/^\d+$/.test(name) || isInternalAttribute(name)) continue;
		if (!/^[a-z_:][a-z0-9_.:-]*$/i.test(name)) continue;
		output.push([name, value === true ? null : readString(value)]);
	}

	return mergeAttributes(output);
}

/**
 * Recover authored attributes from the enclosing source when inline parsing has discarded them.
 * @param node Inline node whose parent contains the original source.
 * @param tag Element name to locate in the declaration.
 * @returns Attribute pairs recovered from the inline declaration, or an empty list.
 */
export function readInlineSourceAttributes(
	node: AsciidocNode,
	tag: string,
): HtmlAttribute[] {
	const source = node.getParent?.()?.getSource?.() ?? "";
	const text = node.getText?.() ?? "";
	if (!source || !text) return [];

	if (!tag) {
		/** Normalize markup and entities for comparison with the original inline text. */
		const plain = (value: string) =>
			value
				.replace(/&amp;/g, "&")
				.replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (_all, n: string) =>
					String.fromCodePoint(
						n.charAt(0).toLowerCase() === "x"
							? Number.parseInt(n.slice(1), 16)
							: Number(n),
					),
				)
				.replace(/<[^>]*>/g, "")
				.replace(/&nbsp;|&#160;|&#x[aA]0;/g, "\u00a0")
				.replace(/\s+/g, " ")
				.replace(/\[[^\]]+\]#{1,2}/g, "")
				.replace(/[`*_#]/g, "");
		const candidates = [...source.matchAll(/\[([^\]]+)\](#{1,2})/g)].map(
			(open) => {
				const start = (open.index ?? 0) + open[0].length;
				const end = source.indexOf(open[2] || "#", start);
				return ["", open[1] || "", source.slice(start, end)] as const;
			},
		);
		const match = candidates.find(
			(candidate) =>
				plain(candidate[2]) === plain(text) &&
				(!node.role || candidate[1].startsWith(node.role)),
		);
		if (!match || !/^[a-z_:][a-z0-9_.:-]*=/i.test(match[1] ?? "")) return [];
		return splitAttributeList(match[1] ?? "").flatMap((entry) => {
			const item =
				/^([a-z_:][a-z0-9_.:-]*)=(?:"([^"]*)"|'([^']*)'|(.*))$/i.exec(entry);
			return item
				? [
						[
							item[1] ?? "",
							item[2] ?? item[3] ?? item[4] ?? "",
						] as HtmlAttribute,
					]
				: [];
		});
	}

	const expression = new RegExp(
		`\\[${escapeRegExp(tag)}((?:[^\\]"']|"[^"]*"|'[^']*')*)\\](#{1,2})${escapeRegExp(text)}\\2`,
		"i",
	);
	/** Normalize markup and entities for comparison with the original inline text. */
	const plain = (value: string) =>
		value
			.replace(/&amp;/g, "&")
			.replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (_all, n: string) =>
				String.fromCodePoint(
					n.charAt(0).toLowerCase() === "x"
						? Number.parseInt(n.slice(1), 16)
						: Number(n),
				),
			)
			.replace(/<[^>]*>/g, "")
			.replace(/[`*_]/g, "");
	const candidate = [
		...source.matchAll(/\[([^\]]+)\](#{1,2})([\s\S]*?)\2/g),
	].find(
		(m) => m[1]?.startsWith(`${tag},`) && plain(m[3] ?? "") === plain(text),
	);
	const attributeList =
		source.match(expression)?.[1] ?? candidate?.[1]?.slice(tag.length);
	if (!attributeList) return [];

	// Shorthand roles/IDs precede the comma-separated named attributes.
	return splitAttributeList(
		attributeList.replace(/^[^,]*/, "").slice(1),
	).flatMap((entry) => {
		const match = entry.match(
			/^([a-z_:][a-z0-9_.:-]*)=(?:"([^"]*)"|'([^']*)'|(.*))$/i,
		);
		if (match === null) {
			return /^[a-z_:][a-z0-9_.:-]*$/i.test(entry)
				? [[entry, null] as HtmlAttribute]
				: [];
		}
		if (match[1] === undefined) return [];
		return [
			[match[1], match[2] ?? match[3] ?? match[4] ?? ""] as HtmlAttribute,
		];
	});
}

/** Split comma-separated attributes without splitting quoted values. */
function splitAttributeList(value: string): string[] {
	const entries: string[] = [];
	let quote = "";
	let start = 0;

	for (let index = 0; index < value.length; index += 1) {
		const character = value[index] ?? "";
		if (
			(character === '"' || character === "'") &&
			(quote === "" || quote === character)
		) {
			quote = quote === "" ? character : "";
		} else if (character === "," && quote === "") {
			entries.push(value.slice(start, index).trim());
			start = index + 1;
		}
	}

	entries.push(value.slice(start).trim());
	return entries.filter(Boolean);
}

/** Quote special characters before matching a literal tag or text in the source. */
function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Keep the last value for each attribute name in insertion order. */
function mergeAttributes(attributes: HtmlAttribute[]): HtmlAttribute[] {
	const merged = new Map<string, string | null>();
	for (const [name, value] of attributes) merged.set(name, value);
	return [...merged];
}

/** Identify parser metadata that should not become an HTML attribute. */
function isInternalAttribute(name: string): boolean {
	return [
		"style",
		"role",
		"options",
		"id",
		"reftext",
		"cloaked-context",
	].includes(name);
}

/** Check the syntax of a candidate HTML element name. */
function isValidTagName(value: string): boolean {
	return /^[a-z][a-z0-9-]*$/.test(value);
}

/** Check whether the HTML element omits its closing tag. */
function isVoidTag(tag: string): boolean {
	return [
		"area",
		"base",
		"br",
		"col",
		"embed",
		"hr",
		"img",
		"input",
		"link",
		"meta",
		"param",
		"source",
		"track",
		"wbr",
	].includes(tag);
}

/** Convert text and numeric attributes to strings and ignore other values. */
function readString(value: unknown): string {
	return typeof value === "string" || typeof value === "number"
		? String(value)
		: "";
}

/** Encode special characters for use inside double-quoted HTML attributes. */
function escapeAttribute(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}
