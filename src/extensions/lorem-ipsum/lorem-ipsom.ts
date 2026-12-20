import {
	type AbstractBlock,
	type Block,
	BlockMacroProcessor,
	type Registry,
} from "@asciidoctor/core";

import {
	DEFAULT_OPTIONS as DEFAULTS,
	type LoremOptions,
	readLoremType,
	readOptionalInteger,
	renderLorem,
} from "@tp/tp-utilities/lorem";

/**
 * Block macro `lorem::type[...]` for deterministic lorem generation.
 */
export class LoremIpsumBlockMacro extends BlockMacroProcessor {
	/** Registration settings read by Asciidoctor. */
	static config = {
		/** Block macro name used in AsciiDoc. */
		name: "lorem",
		/** Interpret the bracketed arguments as macro attributes. */
		contentModel: "attributes",
	};

	/**
	 * Generate placeholder HTML and return it without further substitutions.
	 * @param parent Block containing the macro.
	 * @param target Requested output form, such as a paragraph or list.
	 * @param attributes Generation options including lengths and an optional seed.
	 * @returns A passthrough block containing generated placeholder text or lists.
	 */
	override process(
		parent: AbstractBlock,
		target: string,
		attributes: Record<string, unknown>,
	): Block {
		const options = readOptions(target, attributes);

		return this.createBlock(
			parent as Block,
			"pass",
			renderLorem(options, "asciidoc"),
			{},
			{
				subs: [],
			},
		);
	}
}

/**
 * Register the lorem macro on a document extension registry.
 * @param registry Asciidoctor extension registry that will receive the lorem macro.
 * @returns No value. Registration modifies the supplied registry.
 */
export function registerLoremIpsum(registry: Registry): void {
	registry.blockMacro(LoremIpsumBlockMacro);
}

/** Combine the target and macro attributes with the generator defaults. */
function readOptions(
	target: string,
	attributes: Record<string, unknown>,
): LoremOptions {
	const options: LoremOptions = {
		type: readLoremType(
			target || readAttribute(attributes, "type") || DEFAULTS.type,
		),
		length: readAttribute(attributes, "length") ?? DEFAULTS.length,
		wordsPerSentence:
			readAttribute(attributes, "wordsPerSentence", "words-per-sentence") ??
			DEFAULTS.wordsPerSentence,
		sentencesPerParagraph:
			readAttribute(
				attributes,
				"sentencesPerParagraph",
				"sentences-per-paragraph",
			) ?? DEFAULTS.sentencesPerParagraph,
	};
	const seed = readOptionalInteger(readAttribute(attributes, "seed"));
	if (seed !== undefined) options.seed = seed;

	return options;
}

/** Find the first supported attribute value among the supplied names. */
function readAttribute(
	attributes: Record<string, unknown>,
	...names: string[]
): string | undefined {
	for (const name of names) {
		const value = attributes[name];
		if (typeof value === "string" || typeof value === "number") {
			return String(value);
		}
	}

	return undefined;
}
