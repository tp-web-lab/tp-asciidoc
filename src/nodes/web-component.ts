import type { AsciidocNode } from "./shared.js";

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

export function isRawTextTag(tag: string): boolean {
	return RAW_TEXT_TAGS.has(tag);
}

export function readBlockComponentTag(node: AsciidocNode): string | null {
	const style = readString(node.getStyle?.() ?? node.getAttribute?.("style"));
	if (!style || style === "open") return "div";
	return isValidTagName(style) ? style : null;
}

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
	const attributes = collectAttributes(node, classes);
	const renderedAttributes = attributes
		.map(([name, value]) =>
			value === null ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`,
		)
		.join("");

	if (isVoidTag(tag)) return `<${tag}${renderedAttributes}>`;
	return `<${tag}${renderedAttributes}>${content}</${tag}>`;
}

export function readRawBlockContent(node: AsciidocNode): string {
	return node.getSource?.() ?? node.getLines?.().join("\n") ?? "";
}

function collectAttributes(
	node: AsciidocNode,
	declarationClasses: string[],
): HtmlAttribute[] {
	const attributes = node.getAttributes?.() ?? {};
	const output: HtmlAttribute[] = [];
	const role = readString(node.role);
	const roleIsDeclaration =
		!readString(node.getStyle?.()) && readInlineComponentTag(node) !== null;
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

function readInlineSourceAttributes(
	node: AsciidocNode,
	tag: string,
): HtmlAttribute[] {
	const source = node.getParent?.()?.getSource?.() ?? "";
	const text = node.getText?.() ?? "";
	if (!source || !tag || !text) return [];

	const expression = new RegExp(
		`\\[${escapeRegExp(tag)}((?:,(?:[^\\]"']+|"[^"]*"|'[^']*')*)?)\\]#${escapeRegExp(text)}#`,
		"i",
	);
	const attributeList = source.match(expression)?.[1];
	if (!attributeList) return [];

	return splitAttributeList(attributeList.slice(1)).flatMap((entry) => {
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

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mergeAttributes(attributes: HtmlAttribute[]): HtmlAttribute[] {
	const merged = new Map<string, string | null>();
	for (const [name, value] of attributes) merged.set(name, value);
	return [...merged];
}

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

function isValidTagName(value: string): boolean {
	return /^[a-z][a-z0-9-]*$/.test(value);
}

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

function readString(value: unknown): string {
	return typeof value === "string" || typeof value === "number"
		? String(value)
		: "";
}

function escapeAttribute(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}
