import {
	convert,
	type Document,
	Extensions,
	load,
	type Registry,
} from "@asciidoctor/core";
import { reportToolLoaded } from "@tp/tp-utilities";

import { SemanticHtml5Converter } from "./converter.js";
import { registerAdocViewer } from "./extensions/adocviewer/adocviewer.js";
import { registerBrowserAssets } from "./extensions/browser-assets/browser-assets.js";
import { registerLoremIpsum } from "./extensions/lorem-ipsum/lorem-ipsom.js";
import { registerWebComponents } from "./extensions/web-component/web-component.js";

export type TpAsciidocOptions = Record<string, unknown>;

/**
 * High-level asynchronous AsciiDoc parser and semantic HTML renderer.
 */
export class TpAsciidocParser {
	readonly converter: SemanticHtml5Converter;
	readonly extensions: Registry;
	options: TpAsciidocOptions;

	public constructor(options: TpAsciidocOptions = {}) {
		reportToolLoaded("asciidoctor", "Asciidoctor");
		this.options = { ...options };
		this.converter = new SemanticHtml5Converter();
		this.extensions = Extensions.create();
		registerAdocViewer(this.extensions);
		registerBrowserAssets(this.extensions);
		registerLoremIpsum(this.extensions);
		registerWebComponents(this.extensions);
	}

	public configure(options: TpAsciidocOptions): void {
		this.options = { ...this.options, ...options };
	}

	/** Enable UI macros by default while retaining explicit attribute overrides. */
	private resolveOptions(options: TpAsciidocOptions): TpAsciidocOptions {
		const resolved = { ...this.options, ...options };
		const attributes = resolved.attributes;
		return {
			...resolved,
			attributes:
				typeof attributes === "string"
					? `experimental@ ${attributes}`
					: Array.isArray(attributes)
						? ["experimental@", ...attributes]
						: { experimental: "@", ...(attributes as Record<string, unknown>) },
		};
	}

	/** Parse source into an Asciidoctor document using the semantic converter. */
	public async parse(
		source: string,
		options: TpAsciidocOptions = {},
	): Promise<Document> {
		const document = await load(source, {
			extension_registry: this.extensions,
			...this.resolveOptions(options),
		});
		document.setConverter(this.converter);

		return document;
	}

	/** Render source as embeddable semantic HTML. */
	public async render(
		source: string,
		options: TpAsciidocOptions = {},
	): Promise<string> {
		const output = await convert(source, {
			embedded: true,
			extension_registry: this.extensions,
			...this.resolveOptions(options),
			converter: this.converter,
		});

		if (typeof output !== "string") {
			throw new TypeError("AsciiDoc conversion did not produce HTML.");
		}

		return output;
	}

	/** Alias of render, matching Asciidoctor's conversion terminology. */
	public async convert(
		source: string,
		options: TpAsciidocOptions = {},
	): Promise<string> {
		return this.render(source, options);
	}
}
