import {
	type AbstractBlock,
	type Block,
	BlockMacroProcessor,
	type Registry,
} from "@asciidoctor/core";

import { DICTIONARY } from "./dictionary.js";

/** Output forms supported by the lorem macro. */
type LoremType = "sentence" | "title" | "p" | "dl" | "ol" | "ul";
/** Generation settings resolved from the macro target and attributes. */
type LoremOptions = {
	/** Kind of text or list to generate. */
	type: LoremType;
	/** Paragraph or item count, given as a number or inclusive range. */
	length: string;
	/** Fixed word count or inclusive range per sentence. */
	wordsPerSentence: string;
	/** Fixed sentence count or inclusive range per paragraph. */
	sentencesPerParagraph: string;
	/** Seed for reproducible word and length choices. */
	seed?: number;
};

const DEFAULTS: LoremOptions = {
	type: "p",
	length: "3-5",
	wordsPerSentence: "4-16",
	sentencesPerParagraph: "3-6",
};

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
			render(options),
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
		type: readType(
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
	const seed = readInteger(readAttribute(attributes, "seed"));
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

/**
 * Select a random number generator and render the requested output form.
 * @param source AsciiDoc text to convert.
 * @param options Conversion settings for this call.
 * @returns An HTML fragment or a standalone document, as produced by {@link convert}.
 */
function render(options: LoremOptions): string {
	const random =
		options.seed === undefined ? Math.random : seeded(options.seed);

	switch (options.type) {
		case "sentence":
			return escapeHtml(createSentence(random, options));
		case "title":
			return escapeHtml(createTitle(random, options));
		case "dl":
			return renderDefinitionList(random, options);
		case "ol":
		case "ul":
			return renderList(random, options, options.type);
		default:
			return renderParagraphs(random, options);
	}
}

/** Generate paragraphs with independently sampled sentence counts. */
function renderParagraphs(random: () => number, options: LoremOptions): string {
	return Array.from({ length: range(options.length, random) }, () => {
		const sentences = Array.from(
			{ length: range(options.sentencesPerParagraph, random) },
			() => createSentence(random, options),
		).join(" ");

		return `<p>${escapeHtml(sentences)}</p>`;
	}).join("\n");
}

/** Build an ordered or unordered list of placeholder items. */
function renderList(
	random: () => number,
	options: LoremOptions,
	tag: "ol" | "ul",
): string {
	const items = Array.from(
		{ length: range(options.length, random) },
		() => `<li>${escapeHtml(createSentence(random, options))}</li>`,
	).join("\n");

	return `<${tag}>\n${items}\n</${tag}>`;
}

/** Pair generated terms with sentence definitions. */
function renderDefinitionList(
	random: () => number,
	options: LoremOptions,
): string {
	const items = Array.from({ length: range(options.length, random) }, () => {
		const term = createTitle(random, {
			...options,
			wordsPerSentence: "1-3",
		});
		return `<dt>${escapeHtml(term)}</dt>\n<dd>${escapeHtml(createSentence(random, options))}</dd>`;
	}).join("\n");

	return `<dl>\n${items}\n</dl>`;
}

/** Generate a capitalized sentence with a final period. */
function createSentence(random: () => number, options: LoremOptions): string {
	const value = words(random, range(options.wordsPerSentence, random)).join(
		" ",
	);
	return `${capitalize(value)}.`;
}

/** Generate a title from a sample of dictionary words. */
function createTitle(random: () => number, options: LoremOptions): string {
	return words(random, range(options.wordsPerSentence, random))
		.map(capitalize)
		.join(" ");
}

/** Draw the requested number of words from the dictionary. */
function words(random: () => number, count: number): string[] {
	return Array.from(
		{ length: count },
		() => DICTIONARY[Math.floor(random() * DICTIONARY.length)] ?? "lorem",
	);
}

/** Resolve a supported output form or use the default. */
function readType(value: string): LoremType {
	return ["sentence", "title", "p", "dl", "ol", "ul"].includes(value)
		? (value as LoremType)
		: "p";
}

/** Resolve a fixed count or sample an integer from an inclusive range. */
function range(value: string, random: () => number): number {
	const interval = value.match(/^(\d+)\s*-\s*(\d+)$/);
	if (interval) {
		const first = Number.parseInt(interval[1] ?? "0", 10);
		const second = Number.parseInt(interval[2] ?? String(first), 10);
		const min = Math.min(first, second);
		const max = Math.max(first, second);
		return min + Math.floor(random() * (max - min + 1));
	}

	return Math.max(0, readInteger(value) ?? 1);
}

/** Read a finite integer when the attribute provides one. */
function readInteger(value: string | undefined): number | undefined {
	if (value === undefined) return undefined;
	const parsed = Number.parseInt(value, 10);
	return Number.isFinite(parsed) ? parsed : undefined;
}

/** Create a repeatable stream of pseudorandom numbers from a seed. */
function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state += 0x6d2b79f5;
		let value = state;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

/** Uppercase the first character of a generated string. */
function capitalize(value: string): string {
	return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Escape generated text before inserting it into HTML. */
function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
