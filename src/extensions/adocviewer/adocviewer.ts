import {
	type AbstractBlock,
	type Block,
	BlockProcessor,
	type Document,
	Preprocessor,
	type PreprocessorReader,
	type Reader,
	type Registry,
} from "@asciidoctor/core";

const PROTECTED_INCLUDE = "__TP_ADOCVIEWER_INCLUDE__::";

/** Protects include directives until the adocviewer runtime parses its source. */
export class AdocViewerIncludePreprocessor extends Preprocessor {
	/**
	 * Defer includes in viewer examples until their source is converted.
	 * @param _document Document being preprocessed. The processor only needs its reader.
	 * @param reader Reader containing the original AsciiDoc lines.
	 * @returns The same reader with viewer includes protected.
	 */
	override process(
		_document: Document,
		reader: PreprocessorReader,
	): PreprocessorReader {
		protectAdocViewerIncludes(reader.lines);
		return reader;
	}
}

/**
 * Delimited `[adocviewer]` block that emits a browser-hydratable placeholder.
 */
export class AdocViewerBlock extends BlockProcessor {
	/** Registration settings read by Asciidoctor. */
	static config = {
		/** Name used in AsciiDoc source. */
		name: "adocviewer",
		/** Block contexts accepted by this processor. */
		contexts: ["listing", "literal", "open", "example"],
		/** Preserve the block body without AsciiDoc substitutions. */
		contentModel: "verbatim",
	};

	/**
	 * Restore deferred includes and emit a viewer placeholder as a passthrough block.
	 * @param parent Block containing this declaration.
	 * @param reader Reader for the verbatim block body.
	 * @param attributes Viewer layout and behavior options.
	 * @returns A passthrough block containing the viewer placeholder.
	 */
	override process(
		parent: AbstractBlock,
		reader: Reader,
		attributes: Record<string, unknown>,
	): Block {
		const source = reader
			.getLines()
			.join("\n")
			.replaceAll(PROTECTED_INCLUDE, "include::");
		const html = renderPlaceholder(source, attributes);

		return this.createBlock(parent as Block, "pass", html, {}, { subs: [] });
	}
}

/**
 * Register adocviewer in an Asciidoctor document extension registry.
 * @param registry Asciidoctor extension registry that will receive the viewer preprocessor and block processor.
 * @returns No value. Registration modifies the supplied registry.
 */
export function registerAdocViewer(registry: Registry): void {
	registry.preprocessor(AdocViewerIncludePreprocessor);
	registry.block(AdocViewerBlock);
}

/** Mask include directives in viewer blocks in place before the outer document is parsed. */
function protectAdocViewerIncludes(lines: string[]): void {
	let pendingAdocViewer = false;
	let delimiter = "";

	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index] ?? "";

		if (delimiter !== "") {
			if (line === delimiter) {
				delimiter = "";
				continue;
			}

			lines[index] = line.replace(/^(\s*)include::/, `$1${PROTECTED_INCLUDE}`);
			continue;
		}

		if (/^\[adocviewer(?:[,%#][^\]]*)?\]\s*$/.test(line)) {
			pendingAdocViewer = true;
			continue;
		}

		if (pendingAdocViewer) {
			if (/^(?:\.{4,}|-{2,}|={4,})$/.test(line)) {
				delimiter = line;
			}
			pendingAdocViewer = false;
		}
	}
}

/** Encode the source and display settings for the browser viewer. */
function renderPlaceholder(
	source: string,
	attributes: Record<string, unknown>,
): string {
	const id = readAttribute(attributes, "id");
	const role = readAttribute(attributes, "role");
	const sourceContext = readAttribute(attributes, "data-tp-source");
	const layout = readLayout(readAttribute(attributes, "layout"));
	const allowScript = hasOption(attributes, "allow-script");
	const classes = ["tp-adocviewer", role].filter(Boolean).join(" ");
	const idAttribute = id ? ` id="${escapeAttribute(id)}"` : "";
	const sourceAttribute = sourceContext
		? ` data-tp-source="${escapeAttribute(sourceContext)}"`
		: "";

	return `<tp-adocviewer${idAttribute} class="${escapeAttribute(classes)}" data-adocviewer-layout="${layout}"${allowScript ? " allow-script" : ""}${sourceAttribute}>${viewerContent(source, layout)}</tp-adocviewer>`;
}

/**
 * Shared markup for authored HTML and converted AsciiDoc viewers.
 * @param source AsciiDoc text to embed in the viewer.
 * @param layout Initial pane selection (`both`, `source` or `output`).
 * @returns Inner HTML containing the source template, controls and preview panes.
 */
export function viewerContent(source: string, layout: string): string {
	return `<template class="tp-adocviewer-source">${escapeHtml(source)}</template>
<div class="tp-adocviewer-toolbar">
<label>
<select class="tp-adocviewer-layout" aria-label="Layout">
<option value="both"${layout === "both" ? " selected" : ""}>Both</option>
<option value="source"${layout === "source" ? " selected" : ""}>Source only</option>
<option value="output"${layout === "output" ? " selected" : ""}>Output only</option>
</select>
</label>
<label>
<select class="tp-adocviewer-mode" aria-label="Output mode">
<option value="render">Rendered HTML</option>
<option value="html">HTML code</option>
</select>
</label>
</div>
<div class="tp-adocviewer-start">
<div class="tp-adocviewer-start-controls"></div>
<div class="tp-adocviewer-source-output"></div>
</div>
<div class="tp-adocviewer-end">
<div class="tp-adocviewer-output"></div>
</div>`;
}

/** Check whether an option is enabled on the viewer block. */
function hasOption(attributes: Record<string, unknown>, name: string): boolean {
	if (`${name}-option` in attributes) return true;

	const options = attributes.options;
	if (Array.isArray(options)) return options.includes(name);
	if (options instanceof Set) return options.has(name);
	if (typeof options === "string") {
		return options
			.split(",")
			.map((option) => option.trim())
			.includes(name);
	}

	return false;
}

/** Read a viewer attribute from the Asciidoctor attribute map. */
function readAttribute(
	attributes: Record<string, unknown>,
	name: string,
): string {
	const value = attributes[name];
	return typeof value === "string" || typeof value === "number"
		? String(value)
		: "";
}

/** Select the initial panes, defaulting to both source and output. */
function readLayout(value: string): "both" | "source" | "output" {
	return value === "source" || value === "output" ? value : "both";
}

/** Escape source text for embedding in HTML. */
function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/** Escape a value for a quoted HTML attribute. */
function escapeAttribute(value: string): string {
	return escapeHtml(value).replaceAll('"', "&quot;");
}
