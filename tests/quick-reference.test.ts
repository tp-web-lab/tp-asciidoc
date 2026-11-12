import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { quickReferenceSource } from "../scripts/quick-reference-source.js";
import { TpAsciidocParser } from "../src/parser.js";

describe("official AsciiDoc Syntax Quick Reference", () => {
	it("resolves every Antora example include and renders the complete reference", async () => {
		const source = quickReferenceSource();
		expect(source).not.toMatch(/^include::[^:]+:(example|partial)\$/m);
		const parser = new TpAsciidocParser();
		const html = await parser.render(source, {
			safe: "secure",
			attributes: {
				"source-language": "asciidoc",
				"listing-caption": "Example",
			},
		});
		const document = new JSDOM(html).window.document;
		expect(source).toBe(
			readFileSync(
				new URL(
					"./fixtures/syntax-quick-reference/standalone.adoc",
					import.meta.url,
				),
				"utf8",
			),
		);
		expect(html).not.toContain("Unresolved directive");
		expect(document.querySelectorAll("h2")).toHaveLength(29);
		expect(document.querySelectorAll("table")).toHaveLength(15);
		expect(document.querySelectorAll("pre")).toHaveLength(112);
		expect(document.body.textContent).toContain("Paragraphs");
		expect(document.body.textContent).toContain("Markdown compatibility");
		expect(document.querySelectorAll("table").length).toBeGreaterThan(5);
		expect(document.querySelectorAll("pre").length).toBeGreaterThan(90);
		expect(document.querySelector("strong")).not.toBeNull();
		expect(document.querySelector("ol")).not.toBeNull();
		expect(document.querySelector("ul")).not.toBeNull();
		expect(document.querySelector("dl")).not.toBeNull();
		expect(document.querySelector("blockquote")).not.toBeNull();
	});
});
