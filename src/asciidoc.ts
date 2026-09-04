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
export {
	type TpAsciidocOptions,
	TpAsciidocParser,
} from "./parser.js";
export {
	type AdocViewerRuntimeOptions,
	renderAdocViewers,
} from "./renderers/adocviewer.js";

import { TpAsciidocParser } from "./parser.js";

const defaultParser = new TpAsciidocParser();

/** Convert AsciiDoc source to embeddable semantic HTML. */
export async function render(
	source: string,
	options: Record<string, unknown> = {},
): Promise<string> {
	return defaultParser.render(source, options);
}

/** Alias of render. */
export async function convert(
	source: string,
	options: Record<string, unknown> = {},
): Promise<string> {
	return defaultParser.convert(source, options);
}
