import {
	type AbstractBlock,
	type Block,
	BlockProcessor,
	type Reader,
	type Registry,
} from "@asciidoctor/core";

import { renderComponent } from "../../nodes/web-component.js";

/** Base processor for HTML elements whose contents must survive AsciiDoc parsing unchanged. */
abstract class RawHtmlBlock extends BlockProcessor {
	/** HTML element emitted by the concrete processor. */
	abstract readonly tagName: "script" | "style" | "textarea" | "template";

	/**
	 * Wrap the verbatim body in its HTML element and return a passthrough block.
	 * @param parent Block containing this declaration.
	 * @param reader Reader for the verbatim block body.
	 * @param attributes Attributes to serialize on the HTML element.
	 * @returns A passthrough block containing the complete HTML element.
	 */
	override process(
		parent: AbstractBlock,
		reader: Reader,
		attributes: Record<string, unknown>,
	): Block {
		const html = renderComponent(
			{
				id: readString(attributes.id),
				role: readString(attributes.role),
				getStyle: () => this.tagName,
				getAttributes: () => attributes,
			},
			this.tagName,
			reader.getLines().join("\n"),
		);

		return this.createBlock(parent as Block, "pass", html, {}, { subs: [] });
	}
}

/** Preserve the contents of an HTML `script` element. */
export class ScriptBlock extends RawHtmlBlock {
	/** Registration settings read by Asciidoctor. */
	static config = {
		/** Name used in AsciiDoc source. */
		name: "script",
		/** Block contexts accepted by this processor. */
		contexts: ["example", "listing", "literal", "open"],
		/** Preserve the block body without AsciiDoc substitutions. */
		contentModel: "verbatim",
	};

	/** HTML tag used for this block. */
	readonly tagName = "script" as const;
}

/** Preserve the contents of an HTML `style` element. */
export class StyleBlock extends RawHtmlBlock {
	/** Registration settings read by Asciidoctor. */
	static config = {
		/** Name used in AsciiDoc source. */
		name: "style",
		/** Block contexts accepted by this processor. */
		contexts: ["example", "listing", "literal", "open"],
		/** Preserve the block body without AsciiDoc substitutions. */
		contentModel: "verbatim",
	};

	/** HTML tag used for this block. */
	readonly tagName = "style" as const;
}

/** Preserve the contents of an HTML `textarea` element. */
export class TextareaBlock extends RawHtmlBlock {
	/** Registration settings read by Asciidoctor. */
	static config = {
		/** Name used in AsciiDoc source. */
		name: "textarea",
		/** Block contexts accepted by this processor. */
		contexts: ["example", "listing", "literal", "open"],
		/** Preserve the block body without AsciiDoc substitutions. */
		contentModel: "verbatim",
	};

	/** HTML tag used for this block. */
	readonly tagName = "textarea" as const;
}

/** Preserve the contents of an HTML `template` element. */
export class TemplateBlock extends RawHtmlBlock {
	/** Registration settings read by Asciidoctor. */
	static config = {
		/** Name used in AsciiDoc source. */
		name: "template",
		/** Block contexts accepted by this processor. */
		contexts: ["example", "listing", "literal", "open"],
		/** Preserve the block body without AsciiDoc substitutions. */
		contentModel: "verbatim",
	};

	/** HTML tag used for this block. */
	readonly tagName = "template" as const;
}

/**
 * Register the script, style, textarea and template block processors with
 * an Asciidoctor extension registry. The TP parser already registers them.
 * @param registry Asciidoctor extension registry that will receive the HTML block processors.
 * @returns No value. Registration modifies the supplied registry.
 */
export function registerWebComponents(registry: Registry): void {
	registry.block(ScriptBlock);
	registry.block(StyleBlock);
	registry.block(TextareaBlock);
	registry.block(TemplateBlock);
}

/** Convert text and numeric attributes to strings and ignore unsupported values. */
function readString(value: unknown): string {
	return typeof value === "string" || typeof value === "number"
		? String(value)
		: "";
}
