import {
	convert,
	type Document,
	Extensions,
	load,
	type Registry,
} from "@asciidoctor/core";
import {
	applyNativeAttributes,
	applyNativePresentation,
	extractNativeNumbering,
	numberDocumentHtml,
	reportToolLoaded,
} from "@tp/tp-utilities";
import { SemanticHtml5Converter } from "./converter.js";
import { registerAdocViewer } from "./extensions/adocviewer/adocviewer.js";
import { registerBrowserAssets } from "./extensions/browser-assets/browser-assets.js";
import { registerLoremIpsum } from "./extensions/lorem-ipsum/lorem-ipsom.js";
import { registerWebComponents } from "./extensions/web-component/web-component.js";
import { prepareNestedSpans } from "./nested-spans.js";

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
		const numbering = extractNativeNumbering(source, "asciidoc");
		source = numbering.source;
		const nested = await prepareNestedSpans(source, (body) =>
			this.render(body, { ...options, doctype: "inline" }),
		);
		let output = await convert(nested.source, {
			embedded: true,
			extension_registry: this.extensions,
			...this.resolveOptions(options),
			converter: this.converter,
		});

		if (typeof output !== "string") {
			throw new TypeError("AsciiDoc conversion did not produce HTML.");
		}

		for (const match of [...output.matchAll(/ list-item-markup="([^"]*)"/g)]) {
			const entries = [];
			for (const entry of (match[1] || "").split(";")) {
				const pair = /^\s*([1-9][0-9]*)=(.*)$/.exec(entry);
				if (!pair) throw new SyntaxError("Invalid list-item-markup");
				const html = await convert(decodeURIComponent(pair[2] || ""), {
					embedded: true,
					doctype: "inline",
					extension_registry: this.extensions,
					...this.resolveOptions(options),
					converter: this.converter,
				});
				entries.push(`${pair[1]}=${encodeURIComponent(String(html))}`);
			}
			output = output.replace(
				match[0],
				` list-item-html="${entries.join(";")}"`,
			);
		}
		return numberDocumentHtml(
			applyNativeAttributes(applyNativePresentation(nested.restore(output))),
			numbering.config,
		);
	}

	/** Alias of render, matching Asciidoctor's conversion terminology. */
	public async convert(
		source: string,
		options: TpAsciidocOptions = {},
	): Promise<string> {
		return this.render(source, options);
	}
}
