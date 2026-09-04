import {
	type AbstractBlock,
	type Block,
	BlockProcessor,
	type Reader,
	type Registry,
} from "@asciidoctor/core";

import { renderComponent } from "../../nodes/web-component.js";

abstract class RawHtmlBlock extends BlockProcessor {
	abstract readonly tagName: "script" | "style" | "textarea" | "template";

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

export class ScriptBlock extends RawHtmlBlock {
	static config = {
		name: "script",
		contexts: ["example", "listing", "literal", "open"],
		contentModel: "verbatim",
	};

	readonly tagName = "script" as const;
}

export class StyleBlock extends RawHtmlBlock {
	static config = {
		name: "style",
		contexts: ["example", "listing", "literal", "open"],
		contentModel: "verbatim",
	};

	readonly tagName = "style" as const;
}

export class TextareaBlock extends RawHtmlBlock {
	static config = {
		name: "textarea",
		contexts: ["example", "listing", "literal", "open"],
		contentModel: "verbatim",
	};

	readonly tagName = "textarea" as const;
}

export class TemplateBlock extends RawHtmlBlock {
	static config = {
		name: "template",
		contexts: ["example", "listing", "literal", "open"],
		contentModel: "verbatim",
	};

	readonly tagName = "template" as const;
}

export function registerWebComponents(registry: Registry): void {
	registry.block(ScriptBlock);
	registry.block(StyleBlock);
	registry.block(TextareaBlock);
	registry.block(TemplateBlock);
}

function readString(value: unknown): string {
	return typeof value === "string" || typeof value === "number"
		? String(value)
		: "";
}
