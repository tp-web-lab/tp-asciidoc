export { SemanticHtml5Converter } from "./converter.js";
export {
	AdocViewerBlock,
	registerAdocViewer,
} from "./extensions/adocviewer/adocviewer.js";
export {
	BrowserAssetsPostprocessor,
	registerBrowserAssets,
} from "./extensions/browser-assets/browser-assets.js";
export {
	LoremIpsumBlockMacro,
	registerLoremIpsum,
} from "./extensions/lorem-ipsum/lorem-ipsom.js";
export { registerWebComponents } from "./extensions/web-component/web-component.js";
export type { AsciidocNode } from "./nodes/shared.js";
export {
	type TpAsciidocOptions,
	TpAsciidocParser,
} from "./parser.js";
export {
	type AdocViewerRuntimeOptions,
	renderAdocViewers,
	TpAdocViewer,
} from "./renderers/adocviewer.js";

import type { Document } from "@asciidoctor/core";
import { type TpAsciidocOptions, TpAsciidocParser } from "./parser.js";
import { defineAdocViewer } from "./renderers/adocviewer.js";

defineAdocViewer();
const defaultParser = new TpAsciidocParser();

/**
 * Parse AsciiDoc into an Asciidoctor document (the abstract syntax tree).
 *
 * @param source AsciiDoc text.
 * @param options Optional Asciidoctor settings for this call.
 * @returns The document, with its title, attributes and blocks.
 * @example
 * ```ts
 * import { parse } from "@tp/tp-asciidoc";
 *
 * const doc = await parse("= Greetings\n\nHello!");
 * console.log(doc.getTitle()); // Greetings
 * ```
 */
export async function parse(
	source: string,
	options: TpAsciidocOptions = {},
): Promise<Document> {
	return defaultParser.parse(source, options);
}

/**
 * Convert AsciiDoc to semantic HTML.
 *
 * @param source AsciiDoc text.
 * @param options Optional Asciidoctor settings for this call.
 * @returns An HTML fragment by default. Set `standalone: true` for a full HTML document.
 * @example
 * ```ts
 * import { convert } from "@tp/tp-asciidoc";
 *
 * const html = await convert("Hello, *{name}*!", { attributes: { name: "Ada" } });
 * console.log(html); // <p>Hello, <strong>Ada</strong>!</p>
 * ```
 */
export async function convert(
	source: string,
	options: TpAsciidocOptions = {},
): Promise<string> {
	return defaultParser.convert(source, options);
}

/**
 * Convert AsciiDoc to HTML using the legacy method name.
 * @param source AsciiDoc text to convert.
 * @param options Conversion settings for this call.
 * @returns An HTML fragment or a standalone document, as produced by {@link convert}.
 * @deprecated Use {@link convert} instead.
 */
export const render = convert;

/**
 * Fetch a document and inspect its syntax tree with {@link parse}.
 * @param url Absolute URL or path relative to the current page.
 * @param options Parser settings. Relative includes use the response directory unless `base_dir` is set.
 * @returns The parsed Asciidoctor document.
 * @throws If fetching or parsing fails, including non-success HTTP responses.
 * @example
 * ```ts
 * import { loadAndParse } from "@tp/tp-asciidoc";
 *
 * // Path relative to this API page.
 * const doc = await loadAndParse("../../docs/usage-examples/list.adoc");
 * console.log(doc.getBlocks().map(block => block.getContext())); // ["paragraph", "ulist"]
 * ```
 */
export function loadAndParse(
	url: string | URL,
	options: TpAsciidocOptions = {},
): Promise<Document> {
	return defaultParser.loadAndParse(url, options);
}

/**
 * Fetch a document and generate semantic HTML with {@link convert}.
 * @param url Absolute URL or path relative to the current page.
 * @param options Conversion settings. Relative includes use the response directory unless `base_dir` is set.
 * @returns The converted HTML string.
 * @throws If fetching or conversion fails, including non-success HTTP responses.
 * @example
 * ```ts
 * import { loadAndConvert } from "@tp/tp-asciidoc";
 *
 * // Path relative to this API page.
 * const html = await loadAndConvert("../../docs/usage-examples/list.adoc");
 * console.log(html); // A paragraph followed by a two-item unordered list.
 * ```
 */
export function loadAndConvert(
	url: string | URL,
	options: TpAsciidocOptions = {},
): Promise<string> {
	return defaultParser.loadAndConvert(url, options);
}
