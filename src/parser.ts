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

/**
 * Asciidoctor options shared by `parse` and `convert`.
 *
 * - `attributes` supplies document attributes as an object, string or string array.
 *   The `experimental` attribute is enabled by default.
 * - `doctype` selects the document type (default `"article"`).
 * - `safe` selects the Asciidoctor safe mode (default `"secure"`).
 * - `base_dir` sets the base directory for relative paths.
 * - `sourcemap: true` records source locations on blocks (default `false`).
 * - `standalone: true` requests a complete HTML document from `convert` (default `false`).
 */
export type TpAsciidocOptions = Record<string, unknown>;

/**
 * High-level asynchronous AsciiDoc parser and semantic HTML renderer.
 */
export class TpAsciidocParser {
	/** Semantic HTML converter used by this parser. */
	readonly converter: SemanticHtml5Converter;
	/** Asciidoctor registry containing the TP extensions for this parser. */
	readonly extensions: Registry;
	/** Default settings shared by subsequent calls on this instance. */
	options: TpAsciidocOptions;

	/**
	 * Create an isolated parser and register the built-in TP extensions.
	 * @param options Initial defaults for parsing and conversion.
	 */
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

	/**
	 * Update the defaults for subsequent calls.
	 * @param options Settings to merge shallowly. A supplied attributes object replaces the previous one.
	 * @returns No value. The parser defaults are updated in place.
	 */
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

	/**
	 * Parse AsciiDoc with this parser’s extension registry.
	 * @param source AsciiDoc text.
	 * @param options Settings that override the parser defaults for this call.
	 * @returns The Asciidoctor document tree with the semantic converter attached.
	 */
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

	/**
	 * Convert AsciiDoc to semantic HTML.
	 * @param source AsciiDoc text.
	 * @param options Settings that override the parser defaults for this call.
	 * @returns An HTML fragment by default, or a full document with `standalone: true`.
	 */
	public async convert(
		source: string,
		options: TpAsciidocOptions = {},
	): Promise<string> {
		const numbering = extractNativeNumbering(source, "asciidoc");
		source = numbering.source;
		const nested = await prepareNestedSpans(source, (body) =>
			this.convert(body, { ...options, doctype: "inline" }),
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
		if (
			typeof customElements !== "undefined" &&
			!customElements.get("tp-adocviewer") &&
			output.includes("<tp-adocviewer ")
		) {
			const { defineAdocViewer } = await import("./renderers/adocviewer.js");
			defineAdocViewer();
		}
		return numberDocumentHtml(
			applyNativeAttributes(applyNativePresentation(nested.restore(output))),
			numbering.config,
		);
	}

	/**
	 * Convert AsciiDoc to HTML using the legacy method name.
	 * @param source AsciiDoc text to convert.
	 * @param options Conversion settings for this call.
	 * @returns An HTML fragment or a standalone document, as produced by {@link convert}.
	 * @deprecated Use {@link convert} instead.
	 */
	public render(
		source: string,
		options: TpAsciidocOptions = {},
	): Promise<string> {
		return this.convert(source, options);
	}

	/** Fetch the document and infer a base directory for relative includes when none was supplied. */
	private async fetchSource(url: string | URL, options: TpAsciidocOptions) {
		const response = await fetch(url);
		if (!response.ok)
			throw new Error(`Could not load ${url} (HTTP ${response.status})`);
		const source = await response.text();
		const settings = { ...options };
		if (
			settings.base_dir == null &&
			this.options.base_dir == null &&
			/^https?:/.test(response.url)
		) {
			settings.base_dir = new URL(".", response.url).href.replace(/\/$/, "");
		}
		return { source, settings };
	}

	/**
	 * Fetch an AsciiDoc document and pass it to {@link parse}.
	 * @param url Document URL. Relative includes use the response directory unless a base directory is configured.
	 * @param options Settings that override the parser defaults for this call.
	 * @returns The Asciidoctor document tree with the semantic converter attached.
	 * @throws If the request fails or the server returns an unsuccessful status.
	 */
	public async loadAndParse(
		url: string | URL,
		options: TpAsciidocOptions = {},
	): Promise<Document> {
		const { source, settings } = await this.fetchSource(url, options);
		return this.parse(source, settings);
	}

	/**
	 * Fetch an AsciiDoc document and pass it to {@link convert}.
	 * @param url Document URL. Relative includes use the response directory unless a base directory is configured.
	 * @param options Settings that override the parser defaults for this call.
	 * @returns An HTML fragment by default, or a full document with `standalone: true`.
	 * @throws If the request fails or the server returns an unsuccessful status.
	 */
	public async loadAndConvert(
		url: string | URL,
		options: TpAsciidocOptions = {},
	): Promise<string> {
		const { source, settings } = await this.fetchSource(url, options);
		return this.convert(source, settings);
	}
}
