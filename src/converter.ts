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
	/** Initialize the HTML5 backend and apply the passthrough substitution fix once. */
	public constructor() {
		super("html5");
		fixPassthroughs();
	}

	/**
	 * Render a standalone document with header, navigation, main content and footer landmarks.
	 * @param node The document root.
	 * @returns A standalone HTML document with semantic landmarks.
	 */
	override async convert_document(node: AsciidocNode): Promise<string> {
		return convertDocument(node, () => super.convert_document(node));
	}

	/**
	 * Render an HTML fragment, including author and revision metadata when the title is visible.
	 * @param node The document root.
	 * @returns An embeddable HTML fragment without the document shell.
	 */
	override async convert_embedded(node: AsciidocNode): Promise<string> {
		return convertEmbedded(node, () => super.convert_embedded(node));
	}

	/**
	 * Build the nested section links used by the table of contents.
	 * @param node The document or section whose children form the outline.
	 * @param options Outline settings forwarded to the HTML5 backend.
	 * @returns Nested HTML links to the sections in the outline.
	 */
	override async convert_outline(
		node: AsciidocNode,
		options: Record<string, unknown> = {},
	): Promise<string> {
		return convertOutline(node, () => super.convert_outline(node, options));
	}

	/**
	 * Render a section and transfer its identifier and authored attributes to the heading.
	 * @param node The section with its heading and child blocks.
	 * @returns The section heading and body as HTML.
	 */
	override async convert_section(node: AsciidocNode): Promise<string> {
		return convertSection(node, () => super.convert_section(node));
	}

	/**
	 * Map the admonition kind to a `tp-callout` variant, icon and heading.
	 * @param node The admonition with its type and message.
	 * @returns HTML for the callout and its contents.
	 */
	override async convert_admonition(node: AsciidocNode): Promise<string> {
		return convertAdmonition(node, () => super.convert_admonition(node));
	}

	/**
	 * Render an audio block with optional TP sources, tracks and playback settings.
	 * @param node The audio block with its source and playback attributes.
	 * @returns HTML for the audio player and any associated figure.
	 */
	override async convert_audio(node: AsciidocNode): Promise<string> {
		return convertAudio(node, () => super.convert_audio(node));
	}

	/**
	 * Render the explanations for numbered code callouts as an ordered list.
	 * @param node The callout list linked to numbered code annotations.
	 * @returns An ordered HTML list of callout explanations.
	 */
	override async convert_colist(node: AsciidocNode): Promise<string> {
		return convertColist(node, () => super.convert_colist(node));
	}

	/**
	 * Place description list attributes directly on the `<dl>` element.
	 * @param node The description list containing terms and descriptions.
	 * @returns HTML for the description list and its attributes.
	 */
	override async convert_dlist(node: AsciidocNode): Promise<string> {
		return convertDlist(node, () => super.convert_dlist(node));
	}

	/**
	 * Render a figure, media container or custom element according to the example block attributes.
	 * @param node The example block and its element declaration.
	 * @returns HTML for the example or the element selected by its attributes.
	 */
	override async convert_example(node: AsciidocNode): Promise<string> {
		return convertExample(node, () => super.convert_example(node));
	}

	/**
	 * Render a discrete heading with its attributes without opening a new section.
	 * @param node The discrete heading and its level.
	 * @returns An HTML heading without a section wrapper.
	 */
	override async convert_floating_title(node: AsciidocNode): Promise<string> {
		return convertFloatingTitle(node, () => super.convert_floating_title(node));
	}

	/**
	 * Render a block image with its figure, caption and optional image transformations.
	 * @param node The block image with its target and caption settings.
	 * @returns HTML for the image and its optional caption.
	 */
	override async convert_image(node: AsciidocNode): Promise<string> {
		return convertImage(node, () => super.convert_image(node));
	}

	/**
	 * Render source code, using a read-only editor for numbered listings and preserving literal tails.
	 * @param node The listing with source text and display options.
	 * @returns HTML for the code listing or read-only editor.
	 */
	override async convert_listing(node: AsciidocNode): Promise<string> {
		return convertListing(node, () => super.convert_listing(node));
	}

	/**
	 * Render preformatted text while preserving explicitly encoded trailing whitespace.
	 * @param node The literal block with its original whitespace.
	 * @returns Preformatted HTML preserving the literal text.
	 */
	override async convert_literal(node: AsciidocNode): Promise<string> {
		return convertLiteral(node, () => super.convert_literal(node));
	}

	/**
	 * Wrap a display math block and its optional caption in a figure.
	 * @param node The display math block and its notation.
	 * @returns HTML for the displayed formula and optional caption.
	 */
	override async convert_stem(node: AsciidocNode): Promise<string> {
		return convertStem(node, () => super.convert_stem(node));
	}

	/**
	 * Render an ordered list with its counter, marker and spacing settings.
	 * @param node The ordered list with numbering attributes.
	 * @returns HTML for the numbered items.
	 */
	override async convert_olist(node: AsciidocNode): Promise<string> {
		return convertOlist(node, () => super.convert_olist(node));
	}

	/**
	 * Render an open block according to its element declaration, preserving raw text where required.
	 * @param node The open block with its optional element declaration.
	 * @returns HTML for the declared element or the block contents.
	 */
	override async convert_open(node: AsciidocNode): Promise<string> {
		return convertOpen(node, () => super.convert_open(node));
	}

	/**
	 * Represent an explicit page break as a horizontal rule with the `page-break` class.
	 * @param node The explicit page break.
	 * @returns An HTML rule marked for pagination.
	 */
	override async convert_page_break(node: AsciidocNode): Promise<string> {
		return convertPageBreak(node, () => super.convert_page_break(node));
	}

	/**
	 * Place authored attributes on the paragraph and keep any block title outside it.
	 * @param node The paragraph with its optional title and attributes.
	 * @returns The paragraph HTML preceded by its title when present.
	 */
	override async convert_paragraph(node: AsciidocNode): Promise<string> {
		return convertParagraph(node, () => super.convert_paragraph(node));
	}

	/**
	 * Render the content before the first section as a semantic section.
	 * @param node The content preceding the first section.
	 * @returns HTML for the introductory content.
	 */
	override async convert_preamble(node: AsciidocNode): Promise<string> {
		return convertPreamble(node, () => super.convert_preamble(node));
	}

	/**
	 * Render a block quotation and retain a figure for its title or attribution when present.
	 * @param node The quotation with optional attribution.
	 * @returns HTML for the quotation and any attribution.
	 */
	override async convert_quote(node: AsciidocNode): Promise<string> {
		return convertQuote(node, () => super.convert_quote(node));
	}

	/**
	 * Render a thematic break using the HTML5 horizontal rule.
	 * @param node The thematic break.
	 * @returns An HTML horizontal rule.
	 */
	override async convert_thematic_break(node: AsciidocNode): Promise<string> {
		return convertThematicBreak(node, () => super.convert_thematic_break(node));
	}

	/**
	 * Render a sidebar as an aside with an optional header.
	 * @param node The sidebar with its optional title.
	 * @returns HTML for the aside and its contents.
	 */
	override async convert_sidebar(node: AsciidocNode): Promise<string> {
		return convertSidebar(node, () => super.convert_sidebar(node));
	}

	/**
	 * Apply column widths, layout and cell borders to the HTML table.
	 * @param node The table with row, cell and column settings.
	 * @returns HTML for the table and its layout attributes.
	 */
	override async convert_table(node: AsciidocNode): Promise<string> {
		return convertTable(node, () => super.convert_table(node));
	}

	/**
	 * Render the table of contents as a navigation landmark.
	 * @param node The table of contents macro.
	 * @returns HTML for the requested table of contents.
	 */
	override async convert_toc(node: AsciidocNode): Promise<string> {
		return convertToc(node, () => super.convert_toc(node));
	}

	/**
	 * Render an unordered list with custom markers and item spacing.
	 * @param node The unordered list with marker settings.
	 * @returns HTML for the bulleted items.
	 */
	override async convert_ulist(node: AsciidocNode): Promise<string> {
		return convertUlist(node, () => super.convert_ulist(node));
	}

	/**
	 * Render a verse block and its optional caption as a figure.
	 * @param node The verse block with line breaks.
	 * @returns HTML for the verse preserving its line structure.
	 */
	override async convert_verse(node: AsciidocNode): Promise<string> {
		return convertVerse(node, () => super.convert_verse(node));
	}

	/**
	 * Render video with optional TP playback settings, alternate sources and subtitle tracks.
	 * @param node The video block with its source and playback attributes.
	 * @returns HTML for the video player and any associated figure.
	 */
	override async convert_video(node: AsciidocNode): Promise<string> {
		return convertVideo(node, () => super.convert_video(node));
	}

	/**
	 * Render a link, anchor or cross-reference using Asciidoctor’s resolved target.
	 * @param node The anchor, link or cross-reference.
	 * @returns HTML for the anchor or resolved reference.
	 */
	override async convert_inline_anchor(node: AsciidocNode): Promise<string> {
		return convertInlineAnchor(node, () => super.convert_inline_anchor(node));
	}

	/**
	 * Render a forced line break inside running text.
	 * @param node The forced line break and its preceding text.
	 * @returns Inline HTML ending in a line break.
	 */
	override async convert_inline_break(node: AsciidocNode): Promise<string> {
		return convertInlineBreak(node, () => super.convert_inline_break(node));
	}

	/**
	 * Render the label of an AsciiDoc button macro using the HTML5 backend.
	 * @param node The button macro and its label.
	 * @returns Inline HTML for the button label.
	 */
	override async convert_inline_button(node: AsciidocNode): Promise<string> {
		return convertInlineButton(node, () => super.convert_inline_button(node));
	}

	/**
	 * Render a numbered callout marker inside a code listing.
	 * @param node The callout marker in a code listing.
	 * @returns HTML for the numbered marker.
	 */
	override async convert_inline_callout(node: AsciidocNode): Promise<string> {
		return convertInlineCallout(node, () => super.convert_inline_callout(node));
	}

	/**
	 * Render an inline footnote reference and its link to the note.
	 * @param node The footnote definition or reference.
	 * @returns HTML for the inline footnote marker.
	 */
	override async convert_inline_footnote(node: AsciidocNode): Promise<string> {
		return convertInlineFootnote(node, () =>
			super.convert_inline_footnote(node),
		);
	}

	/**
	 * Render an inline image with optional transformations and HTML attributes.
	 * @param node The inline image or icon.
	 * @returns HTML for the image or icon within the surrounding text.
	 */
	override async convert_inline_image(node: AsciidocNode): Promise<string> {
		return convertInlineImage(node, () => super.convert_inline_image(node));
	}

	/**
	 * Render an index term according to the HTML5 backend’s visibility rules.
	 * @param node The index entry and its visibility settings.
	 * @returns Inline HTML emitted at the index entry location.
	 */
	override async convert_inline_indexterm(node: AsciidocNode): Promise<string> {
		return convertInlineIndexterm(node, () =>
			super.convert_inline_indexterm(node),
		);
	}

	/**
	 * Render a keyboard shortcut with markup for individual keys.
	 * @param node The keyboard shortcut macro.
	 * @returns HTML for the key or key combination.
	 */
	override async convert_inline_kbd(node: AsciidocNode): Promise<string> {
		return convertInlineKbd(node, () => super.convert_inline_kbd(node));
	}

	/**
	 * Render a menu path with its menu, submenu and item labels.
	 * @param node The menu path macro.
	 * @returns HTML for the menu and selected items.
	 */
	override async convert_inline_menu(node: AsciidocNode): Promise<string> {
		return convertInlineMenu(node, () => super.convert_inline_menu(node));
	}

	/**
	 * Render inline formatting, attributed spans and custom elements, including empty spans.
	 * @param node The formatted text and its roles.
	 * @returns HTML for the text with its formatting or declared element.
	 */
	override async convert_inline_quoted(node: AsciidocNode): Promise<string> {
		return convertInlineQuoted(node, () => super.convert_inline_quoted(node));
	}
}
