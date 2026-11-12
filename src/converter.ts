import { AbstractNode, Html5Converter } from "@asciidoctor/core";
import { convertAdmonition } from "./nodes/admonition.js";
import { convertAudio } from "./nodes/audio.js";
import { convertColist } from "./nodes/colist.js";
import { convertDlist } from "./nodes/dlist.js";
import { convertDocument } from "./nodes/document.js";
import { convertEmbedded } from "./nodes/embedded.js";
import { convertExample } from "./nodes/example.js";
import { convertFloatingTitle } from "./nodes/floating-title.js";
import { convertImage } from "./nodes/image.js";
import { convertInlineAnchor } from "./nodes/inline_anchor.js";
import { convertInlineBreak } from "./nodes/inline_break.js";
import { convertInlineButton } from "./nodes/inline_button.js";
import { convertInlineCallout } from "./nodes/inline_callout.js";
import { convertInlineFootnote } from "./nodes/inline_footnote.js";
import { convertInlineImage } from "./nodes/inline_image.js";
import { convertInlineIndexterm } from "./nodes/inline_indexterm.js";
import { convertInlineKbd } from "./nodes/inline_kbd.js";
import { convertInlineMenu } from "./nodes/inline_menu.js";
import { convertInlineQuoted } from "./nodes/inline_quoted.js";
import { convertListing } from "./nodes/listing.js";
import { convertLiteral } from "./nodes/literal.js";
import { convertOlist } from "./nodes/olist.js";
import { convertOpen } from "./nodes/open.js";
import { convertOutline } from "./nodes/outline.js";
import { convertPageBreak } from "./nodes/page_break.js";
import { convertParagraph } from "./nodes/paragraph.js";
import { convertPreamble } from "./nodes/preamble.js";
import { convertQuote } from "./nodes/quote.js";
import { convertSection } from "./nodes/section.js";
import type { AsciidocNode } from "./nodes/shared.js";
import { convertSidebar } from "./nodes/sidebar.js";
import { convertStem } from "./nodes/stem.js";
import { convertTable } from "./nodes/table.js";
import { convertThematicBreak } from "./nodes/thematic_break.js";
import { convertToc } from "./nodes/toc.js";
import { convertUlist } from "./nodes/ulist.js";
import { convertVerse } from "./nodes/verse.js";
import { convertVideo } from "./nodes/video.js";

const fixedPassthroughNodes = new WeakSet<object>();

/** Compatibility fix for the core 4.0.6 bare pass macro substitution default. */
function fixPassthroughs(): void {
	const prototype = AbstractNode.prototype as unknown as {
		extractPassthroughs: (text: string) => string;
		passthroughs?: Array<{ subs?: string[] }>;
	};
	if (fixedPassthroughNodes.has(prototype)) return;
	fixedPassthroughNodes.add(prototype);
	const extract = prototype.extractPassthroughs;
	prototype.extractPassthroughs = function (text: string): string {
		const result = extract.call(this, text);
		// An omitted substitution list means no substitutions, not BASIC_SUBS.
		for (const pass of this.passthroughs ?? []) {
			if (pass && pass.subs === undefined) pass.subs = [];
		}
		return result;
	};
}

/** HTML5 converter that removes Asciidoctor's presentational div wrappers. */
export class SemanticHtml5Converter extends Html5Converter {
	public constructor() {
		super("html5");
		fixPassthroughs();
	}

	override async convert_document(node: AsciidocNode): Promise<string> {
		return convertDocument(node, () => super.convert_document(node));
	}

	override async convert_embedded(node: AsciidocNode): Promise<string> {
		return convertEmbedded(node, () => super.convert_embedded(node));
	}

	override async convert_outline(
		node: AsciidocNode,
		options: Record<string, unknown> = {},
	): Promise<string> {
		return convertOutline(node, () => super.convert_outline(node, options));
	}

	override async convert_section(node: AsciidocNode): Promise<string> {
		return convertSection(node, () => super.convert_section(node));
	}

	override async convert_admonition(node: AsciidocNode): Promise<string> {
		return convertAdmonition(node, () => super.convert_admonition(node));
	}

	override async convert_audio(node: AsciidocNode): Promise<string> {
		return convertAudio(node, () => super.convert_audio(node));
	}

	override async convert_colist(node: AsciidocNode): Promise<string> {
		return convertColist(node, () => super.convert_colist(node));
	}

	override async convert_dlist(node: AsciidocNode): Promise<string> {
		return convertDlist(node, () => super.convert_dlist(node));
	}

	override async convert_example(node: AsciidocNode): Promise<string> {
		return convertExample(node, () => super.convert_example(node));
	}

	override async convert_floating_title(node: AsciidocNode): Promise<string> {
		return convertFloatingTitle(node, () => super.convert_floating_title(node));
	}

	override async convert_image(node: AsciidocNode): Promise<string> {
		return convertImage(node, () => super.convert_image(node));
	}

	override async convert_listing(node: AsciidocNode): Promise<string> {
		return convertListing(node, () => super.convert_listing(node));
	}

	override async convert_literal(node: AsciidocNode): Promise<string> {
		return convertLiteral(node, () => super.convert_literal(node));
	}

	override async convert_stem(node: AsciidocNode): Promise<string> {
		return convertStem(node, () => super.convert_stem(node));
	}

	override async convert_olist(node: AsciidocNode): Promise<string> {
		return convertOlist(node, () => super.convert_olist(node));
	}

	override async convert_open(node: AsciidocNode): Promise<string> {
		return convertOpen(node, () => super.convert_open(node));
	}

	override async convert_page_break(node: AsciidocNode): Promise<string> {
		return convertPageBreak(node, () => super.convert_page_break(node));
	}

	override async convert_paragraph(node: AsciidocNode): Promise<string> {
		return convertParagraph(node, () => super.convert_paragraph(node));
	}

	override async convert_preamble(node: AsciidocNode): Promise<string> {
		return convertPreamble(node, () => super.convert_preamble(node));
	}

	override async convert_quote(node: AsciidocNode): Promise<string> {
		return convertQuote(node, () => super.convert_quote(node));
	}

	override async convert_thematic_break(node: AsciidocNode): Promise<string> {
		return convertThematicBreak(node, () => super.convert_thematic_break(node));
	}

	override async convert_sidebar(node: AsciidocNode): Promise<string> {
		return convertSidebar(node, () => super.convert_sidebar(node));
	}

	override async convert_table(node: AsciidocNode): Promise<string> {
		return convertTable(node, () => super.convert_table(node));
	}

	override async convert_toc(node: AsciidocNode): Promise<string> {
		return convertToc(node, () => super.convert_toc(node));
	}

	override async convert_ulist(node: AsciidocNode): Promise<string> {
		return convertUlist(node, () => super.convert_ulist(node));
	}

	override async convert_verse(node: AsciidocNode): Promise<string> {
		return convertVerse(node, () => super.convert_verse(node));
	}

	override async convert_video(node: AsciidocNode): Promise<string> {
		return convertVideo(node, () => super.convert_video(node));
	}

	override async convert_inline_anchor(node: AsciidocNode): Promise<string> {
		return convertInlineAnchor(node, () => super.convert_inline_anchor(node));
	}

	override async convert_inline_break(node: AsciidocNode): Promise<string> {
		return convertInlineBreak(node, () => super.convert_inline_break(node));
	}

	override async convert_inline_button(node: AsciidocNode): Promise<string> {
		return convertInlineButton(node, () => super.convert_inline_button(node));
	}

	override async convert_inline_callout(node: AsciidocNode): Promise<string> {
		return convertInlineCallout(node, () => super.convert_inline_callout(node));
	}

	override async convert_inline_footnote(node: AsciidocNode): Promise<string> {
		return convertInlineFootnote(node, () =>
			super.convert_inline_footnote(node),
		);
	}

	override async convert_inline_image(node: AsciidocNode): Promise<string> {
		return convertInlineImage(node, () => super.convert_inline_image(node));
	}

	override async convert_inline_indexterm(node: AsciidocNode): Promise<string> {
		return convertInlineIndexterm(node, () =>
			super.convert_inline_indexterm(node),
		);
	}

	override async convert_inline_kbd(node: AsciidocNode): Promise<string> {
		return convertInlineKbd(node, () => super.convert_inline_kbd(node));
	}

	override async convert_inline_menu(node: AsciidocNode): Promise<string> {
		return convertInlineMenu(node, () => super.convert_inline_menu(node));
	}

	override async convert_inline_quoted(node: AsciidocNode): Promise<string> {
		return convertInlineQuoted(node, () => super.convert_inline_quoted(node));
	}
}
