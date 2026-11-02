import { afterEach, describe, expect, it, vi } from "vitest";

import { TpAsciidocParser } from "../src/asciidoc.js";
import { normalizeEmbeddedStylesheet } from "../src/nodes/shared.js";

describe("TpAsciidocParser", () => {
	const parser = new TpAsciidocParser();

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("renders a paragraph without a presentational div", async () => {
		await expect(parser.render("Hello, *Asciidoctor*")).resolves.toBe(
			"<p>Hello, <strong>Asciidoctor</strong></p>",
		);
	});

	it("preserves CSS style on a paragraph with inline markup and links", async () => {
		const html = await parser.render(
			'[style="margin-bottom:1rem;"]\n*tp-asciidoc* is an adaptation of https://github.com/asciidoctor/asciidoctor.js[`asciidoctor.js`] to make it easy to use *tp-components*.',
		);
		expect(html).toBe(
			'<p style="margin-bottom:1rem;"><strong>tp-asciidoc</strong> is an adaptation of <a href="https://github.com/asciidoctor/asciidoctor.js"><code>asciidoctor.js</code></a> to make it easy to use <strong>tp-components</strong>.</p>',
		);
	});

	it("preserves paragraph identifiers and roles while escaping quoted CSS values", async () => {
		const html = await parser.render(
			`[#intro.lead,style='font-family: "A&B";']\nText.`,
		);
		expect(html).toContain(
			'<p id="intro" class="lead" style="font-family: &quot;A&amp;B&quot;;">Text.</p>',
		);
	});

	it("does not treat named block styles as CSS or leak styles to following paragraphs", async () => {
		const html = await parser.render(
			'[normal]\nFirst.\n\n[style="margin-bottom:1rem;"]\nSecond.\n\nThird.',
		);
		expect(html).toContain("<p>First.</p>");
		expect(html).toContain('<p style="margin-bottom:1rem;">Second.</p>');
		expect(html).toContain("<p>Third.</p>");
		expect(html.match(/style=/g)).toHaveLength(1);
	});

	it("renders lists without an enclosing div", async () => {
		const html = await parser.render("* one\n* two");

		expect(html).toBe(
			"<ul>\n<li>\n<p>one</p>\n</li>\n<li>\n<p>two</p>\n</li>\n</ul>",
		);
		expect(html).not.toContain("<div");
	});

	it("uses semantic section elements", async () => {
		const html = await parser.render("== A section\n\nContent");

		expect(html).toContain('<section class="sect1">');
		expect(html).toContain("<p>Content</p>");
		expect(html).not.toContain('<div class="sectionbody">');
	});

	it("preserves the preamble in embedded output", async () => {
		const html = await parser.render(
			"= A document\n:showtitle:\n\nPreamble.\n\n== A section\n\nContent.",
		);

		expect(html).toContain(
			'<section id="preamble">\n<p>Preamble.</p>\n</section>',
		);
		expect(html).toContain('<section class="sect1">');
	});

	it("renders admonitions as asides instead of layout tables", async () => {
		const html = await parser.render("NOTE: Pay attention.");

		expect(html).toBe(
			'<aside class="admonitionblock note">\n<header class="title">Note</header>\n<p>Pay attention.</p>\n</aside>',
		);
		expect(html).not.toContain("<table>");
	});

	it("attaches the semantic converter to parsed documents", async () => {
		const document = await parser.parse("A paragraph");

		await expect(document.convert()).resolves.toBe("<p>A paragraph</p>");
	});

	it("normalizes obsolete declarations in an embedded stylesheet", () => {
		const css = normalizeEmbeddedStylesheet(
			"button{-webkit-appearance:button;} .group{*zoom:1;}",
		);

		expect(css).toContain("-webkit-appearance:button;appearance:button;");
		expect(css).toContain("zoom:1;");
		expect(css).not.toContain("*zoom:1;");
	});

	it("renders deterministic lorem paragraphs from a block macro", async () => {
		const source =
			"lorem::p[length=2,wordsPerSentence=3,sentencesPerParagraph=1,seed=42]";
		const first = await parser.render(source);
		const second = await parser.render(source);

		expect(first).toBe(second);
		expect(first.match(/<p>/g)).toHaveLength(2);
		expect(first).not.toContain("lorem::");
	});

	it("renders lorem lists without presentational wrappers", async () => {
		const html = await parser.render(
			"lorem::ul[length=2,wordsPerSentence=2,seed=7]",
		);

		expect(html).toMatch(/^<ul>\n(?:<li>.*<\/li>\n){2}<\/ul>$/);
		expect(html).not.toContain("<div");
	});

	it("renders an adocviewer block as a browser placeholder", async () => {
		const html = await parser.render(
			"[adocviewer]\n....\n== Preview\n\nHello, _AsciiDoc_.\n....",
		);

		expect(html).toContain('class="tp-adocviewer"');
		expect(html).toContain('data-adocviewer-allow-script="false"');
		expect(html).toContain('class="tp-adocviewer-source"');
		expect(html).toContain(">Both</option>");
		expect(html).not.toContain("Disposition");
		expect(html).not.toContain("Affichage");
		expect(html).toContain("== Preview");
		expect(html).toContain("Hello, _AsciiDoc_.");
	});

	it("preserves the explicit adocviewer allow-script option", async () => {
		const html = await parser.render(
			"[adocviewer%allow-script]\n....\nContent.\n....",
		);

		expect(html).toContain('data-adocviewer-allow-script="true"');
	});

	it("preserves include directives in adocviewer source", async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
		const html = await new TpAsciidocParser().render(
			"[adocviewer]\n....\ninclude::advanced-example.adoc[]\n....",
		);

		expect(html).toContain("include::advanced-example.adoc[]");
		expect(html).not.toContain("__TP_ADOCVIEWER_INCLUDE__");
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
