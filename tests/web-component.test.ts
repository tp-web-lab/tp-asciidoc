import { describe, expect, it } from "vitest";

import { TpAsciidocParser } from "../src/parser.js";

describe("web-component extension", () => {
	it("keeps heading text and empty reference anchors in the same line", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(
			"[h1]\n====\n[span#anchor]\n--\n--\n\nA *title*\n====",
		);
		expect(html).toContain('<span id="anchor"></span>');
		expect(html).toContain("<strong>title</strong>");
		expect(html).not.toContain("<p>");
	});
	it("renders a block component with AsciiDoc attributes", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(
			"[tp-card.notice%open#demo,variant=info]\n--\nHello, *component*.\n--",
		);

		expect(html).toBe(
			'<tp-card id="demo" class="notice" variant="info" open><p>Hello, <strong>component</strong>.</p></tp-card>',
		);
	});

	it("uses div as the default block element", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render("--\nDefault container.\n--");

		expect(html).toBe("<div><p>Default container.</p></div>");
	});

	it("supports nested components by using an example block as the outer delimiter", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(`[tp-asciidoc]
--
[script,type="tp/asciidoc"]
------
= Document Title
:showtitle:
:toc:

Preamble.

== Section title

Content.
------
--`);

		expect(html).toContain('<tp-asciidoc><script type="tp/asciidoc">');
		expect(html).toContain(":showtitle:\n:toc:\n\nPreamble.");
		expect(html).toContain("== Section title");
		expect(html).toContain("</script></tp-asciidoc>");
	});

	it("renders inline and void elements without a web-component macro", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(
			"Choose [button.primary#continue]#Continue#, [tp-badge.success]#ready#, or [input.field%disabled]#ignored#.",
		);

		expect(html).toContain(
			'<button id="continue" class="primary">Continue</button>',
		);
		expect(html).toContain('<tp-badge class="success">ready</tp-badge>');
		expect(html).toContain('<input class="field" disabled>');
	});

	it("preserves explicit CSS roles including hyphenated names", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(
			"We need [.line-through]#ten# twenty VMs. [.underline]#Underlined# [.custom-role]#Custom# [mark]#Highlight# [.mark]#Role#.",
		);
		expect(html).toContain('<span class="line-through">ten</span>');
		expect(html).toContain('<span class="underline">Underlined</span>');
		expect(html).toContain('<span class="custom-role">Custom</span>');
		expect(html).toContain("<mark>Highlight</mark>");
		expect(html).toContain('<span class="mark">Role</span>');
	});

	it("preserves named attributes on inline web components", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(
			'Build status: [tp-badge,variant="success",pill]#Ready#.',
		);

		expect(html).toBe(
			'<p>Build status: <tp-badge variant="success" pill>Ready</tp-badge>.</p>',
		);
	});

	it("renders standard HTML elements as inline and block components", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(`[section.notice]
====
An inline [mark]#highlight#, an image [img,src=icon.svg,alt=Icon]#ignored#, and a selector [select]#Choice#.
====`);

		expect(html).toContain('<section class="notice">');
		expect(html).toContain("<mark>highlight</mark>");
		expect(html).toContain("<img");
		expect(html).toContain("<select>Choice</select>");
	});

	it("renders inline options directly inside a select block", async () => {
		const html = await new TpAsciidocParser().render(`[select]
====
[option%value]#Random puzzle#
[option,value="0"]#Basic usage#
====`);
		expect(html.replace(/>\s+</g, "><")).toContain(
			'<select><option value>Random puzzle</option><option value="0">Basic usage</option></select>',
		);
	});

	it("renders ruby helpers inline and param as a void block element", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(`[ruby]#漢# [rp]#(# [rt]#kan#

[param,name=quality,value=high]
====
ignored
====`);

		expect(html).toContain("<ruby>漢</ruby>");
		expect(html).toContain("<rp>(</rp>");
		expect(html).toContain("<rt>kan</rt>");
		expect(html).toContain('<param name="quality" value="high">');
		expect(html).not.toContain("</param>");
	});

	it("preserves raw script source in an example block", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(`[script,type="tp/asciidoc"]
====
= Document title

Content with *AsciiDoc* markup.
====`);

		expect(html).toBe(`<script type="tp/asciidoc">= Document title

Content with *AsciiDoc* markup.</script>`);
	});

	it("preserves every raw-text standard element in block form", async () => {
		const parser = new TpAsciidocParser();
		const html = await parser.render(`[textarea,rows=3]
====
Text with *literal* markup.
====

[template]
====
<tp-card>Template content</tp-card>
====`);

		expect(html).toContain(
			'<textarea rows="3">Text with *literal* markup.</textarea>',
		);
		expect(html).toContain(
			"<template><tp-card>Template content</tp-card></template>",
		);
	});
});

it("keeps heading content inline without a paragraph wrapper", async () => {
	const parser = new TpAsciidocParser();
	const html = await parser.render(
		"[h2,lang=en,id=result]\n====\nA *simple* result\n====",
	);
	expect(html).toContain(
		'<h2 id="result" lang="en">A <strong>simple</strong> result</h2>',
	);
	expect(html).not.toContain("<p>");
});

it("keeps paragraph attributes on the paragraph containing the inline content", async () => {
	const html = await new TpAsciidocParser().render(
		'[p%hidden,id="part",class="note",data-kind="example"]\n====\nText with *emphasis*.\n====',
	);
	expect(html.match(/<p(?:\s|>)/g)).toHaveLength(1);
	expect(html).toContain('id="part"');
	expect(html).toContain('class="note"');
	expect(html).toContain('data-kind="example"');
	expect(html).toMatch(/ hidden(?:=|>)/);
	expect(html).toContain(">Text with <strong>emphasis</strong>.</p>");
});

it("preserves native paragraph IDs, roles, empty values and boolean options", async () => {
	const html = await new TpAsciidocParser().render(
		'[#part.note%hidden,data-kind="",title="A & B",subs="normal"]\nText with *emphasis*.',
	);
	expect(html).toContain('<p id="part" class="note"');
	expect(html).toContain('data-kind=""');
	expect(html).toContain('title="A &amp; B"');
	expect(html).toMatch(/ hidden(?: |>)/);
	expect(html).not.toContain("subs=");
	expect(html).not.toContain("-option=");
	expect(html).toContain(">Text with <strong>emphasis</strong>.</p>");
});

it("keeps paragraph CSS roles that happen to be HTML tag names", async () => {
	const html = await new TpAsciidocParser().render("[.mark%hardbreaks]\nText");
	expect(html).toContain('class="mark"');
	expect(html).not.toContain(" hardbreaks");
});

it("retains counter target attributes around entity-escaped inline content", async () => {
	const html = await new TpAsciidocParser().render(
		'[strong,id="exercise-a",data-numbering="exercise"]##&#96; &#96;## Text',
	);
	expect(html).toContain('data-numbering="exercise"');
	expect(html).toContain('id="exercise-a"');
});

it("retains native attributed spans around entity-escaped formatted text", async () => {
	const html = await new TpAsciidocParser().render(
		'[id="exercise-a",data-numbering="exercise"]##*&#96; &#96;*## Text',
	);
	expect(html).toContain('data-numbering="exercise"');
	expect(html).toContain('id="exercise-a"');
});
