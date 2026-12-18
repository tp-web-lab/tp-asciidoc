import { afterEach, describe, expect, it, vi } from "vitest";

import { convert, parse, TpAsciidocParser } from "../src/asciidoc.js";
import { normalizeEmbeddedStylesheet } from "../src/nodes/shared.js";

describe("simplified API", () => {
	it("reads the document tree and converts the same source with per-call options", async () => {
		const source = "= Greetings\n\nHello, *{name}*!";
		const options = { attributes: { name: "Ada", showtitle: "" } };
		const doc = await parse(source, options);
		expect(doc.getTitle()).toBe("Greetings");
		expect(doc.getBlocks()).toHaveLength(1);
		expect(doc.getAttribute("name")).toBe("Ada");
		expect(await convert(source, options)).toBe(
			"<h1>Greetings</h1>\n<p>Hello, <strong>Ada</strong>!</p>",
		);
		expect(await convert(source)).toBe(
			"<p>Hello, <strong>{name}</strong>!</p>",
		);
		expect(await convert(source, { standalone: true })).toContain(
			"<!DOCTYPE html>",
		);
	});
});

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

	it("shows all authors, email links and revision details with the embedded title", async () => {
		const html = await parser.render(
			"= Title\nAlice <alice@example.org>; Bob <bob@example.org>\nv2.0, 2026-11-12: Draft\n:showtitle:\n\nContent.",
		);
		expect(html).toContain(
			'<p class="author">Alice &lt;<a href="mailto:alice@example.org">alice@example.org</a>&gt;</p>',
		);
		expect(html).toContain('<p class="author">Bob');
		expect(html).toContain("Version 2.0 — 2026-11-12 — Draft");
		expect(html.match(/document-details/g)).toHaveLength(1);
	});

	it("keeps document metadata hidden when the embedded title is hidden", async () => {
		const html = await parser.render(
			"= Title\nAlice <alice@example.org>\n\nContent.",
		);
		expect(html).not.toContain("Alice");
		expect(html).not.toContain("document-details");
	});

	it("preserves annotated source from destructive browser highlighting", async () => {
		const html = await parser.render(
			'[source,ruby]\n----\nputs "Hello" # <1>\n----\n<1> Output',
		);
		expect(html).toContain('class="nohighlight"');
		expect(html).toContain('<b class="conum">(1)</b>');
	});

	it("wraps plain listings in code without adding or removing indentation", async () => {
		const html = await parser.render(".Listing\n----\nfirst\n  second\n----");
		expect(html).toContain("<pre><code>first\n  second</code></pre>");
	});

	it("renders bare pass macros without escaping while preserving explicit substitutions", async () => {
		const html = await parser.render(
			"+++<u>first</u>+++\n\npass:[<u>second</u>]\n\npass:c[<u>escaped</u>]\n\n\\pass:[<u>literal</u>]\n\n----\npass:[<u>code</u>]\n----",
		);
		expect(html).toContain("<p><u>first</u></p>");
		expect(html).toContain("<p><u>second</u></p>");
		expect(html).toContain("&lt;u&gt;escaped&lt;/u&gt;");
		expect(html).toContain("pass:[&lt;u&gt;literal&lt;/u&gt;]");
		expect(html).toContain("pass:[&lt;u&gt;code&lt;/u&gt;]");
	});

	it("preserves raw pass macros in list items and table cells", async () => {
		const html = await parser.render(
			"* pass:[<u>list</u>]\n\n|===\n|pass:[<u>cell</u>]\n|===",
		);
		expect(html).toContain("<u>list</u>");
		expect(html).toContain("<u>cell</u>");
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

	it("renders admonitions as callouts instead of layout tables", async () => {
		const html = await parser.render("NOTE: Pay attention.");

		expect(html).toBe(
			'<tp-callout class="admonitionblock note" variant="info" heading="Note" icon="info">\n<p>Pay attention.</p>\n</tp-callout>',
		);
		expect(html).not.toContain("<table>");
	});

	it.each([
		["NOTE", "info", "info"],
		["TIP", "success", "lightbulb-outline"],
		["IMPORTANT", "brand", "information"],
		["WARNING", "warning", "warning"],
		["CAUTION", "danger", "dangerous"],
	])(
		"renders %s with the %s variant even with font icons",
		async (name, variant, icon) => {
			const html = await parser.render(`:icons: font\n\n${name}: A *message*.`);
			expect(html).toContain(
				`<tp-callout class="admonitionblock ${name.toLowerCase()}" variant="${variant}"`,
			);
			expect(html).toContain(`icon="${icon}"`);
			expect(html).toContain("<p>A <strong>message</strong>.</p>");
			expect(html).not.toContain("<table>");
		},
	);

	it("preserves admonition anchors, roles, captions and rich block content", async () => {
		const html = await parser.render(
			':note-caption: A "note"\n\n[#notice.custom]\n.A *title*\n[NOTE]\n====\nA paragraph.\n\n* First\n* Second\n====',
		);
		expect(html).toContain('id="notice"');
		expect(html).toContain('class="admonitionblock note custom"');
		expect(html).toContain('heading="A &quot;note&quot;"');
		expect(html).toContain('<p class="title">A <strong>title</strong></p>');
		expect(html).toContain("<ul>");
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
		expect(html).not.toContain("allow-script");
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

		expect(html).toMatch(/<tp-adocviewer[^>]* allow-script(?=[ >])/);
		expect(html).not.toContain("data-adocviewer-allow-script");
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

describe("literal and listing captions", () => {
	it("renders untitled preformatted blocks without figures and preserves whitespace", async () => {
		const parser = new TpAsciidocParser();
		expect(await parser.render(" A literal paragraph.\n Another line.")).toBe(
			"<pre>A literal paragraph.\nAnother line.</pre>",
		);
		const html = await parser.render(
			'[#example.custom]\n[source,javascript]\n----\nconst value = "<div>";\n----',
		);
		expect(html).not.toContain("<figure");
		expect(html).toMatch(/<pre[^>]*id="example"/);
		expect(html).toContain("custom");
		expect(html).toContain('data-lang="javascript"');
		expect(html).toContain("&lt;div&gt;");
	});
	it("keeps titled literals and listings in figures with captions", async () => {
		const parser = new TpAsciidocParser();
		for (const source of [
			".Literal title\n....\nLiteral text\n....",
			".Code title\n[source,javascript]\n----\nconst n = 1;\n----",
		]) {
			const html = await parser.render(source);
			expect(html).toContain("<figure");
			expect(html).toContain("<figcaption>");
			expect(html).toContain("<pre");
		}
	});
});
