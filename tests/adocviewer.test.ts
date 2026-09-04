// @vitest-environment jsdom

import { describe, expect, it } from "vitest";

import { TpAsciidocParser } from "../src/parser.js";
import { renderAdocViewers } from "../src/renderers/adocviewer.js";

describe("adocviewer browser renderer", () => {
	it("hydrates source and rendered output panes", async () => {
		const parser = new TpAsciidocParser();
		const root = document.createElement("div");
		root.innerHTML = await parser.render(
			"[adocviewer]\n....\nA _rendered_ paragraph.\n....",
		);

		await renderAdocViewers(root, { parser });

		expect(
			root.querySelector(".tp-adocviewer-source-output code")?.textContent,
		).toBe("A _rendered_ paragraph.");
		expect(
			root.querySelector(".tp-adocviewer-source-output code")?.classList,
		).toContain("hljs");
		expect(
			root.querySelector(".tp-adocviewer-source-output .hljs-emphasis"),
		).not.toBeNull();
		expect(root.querySelector(".tp-adocviewer-output")?.innerHTML).toBe(
			"<p>A <em>rendered</em> paragraph.</p>",
		);
		expect(document.getElementById("tp-adocviewer-styles")).not.toBeNull();
		const styles = document.getElementById("tp-adocviewer-styles")?.textContent;
		expect(styles).toContain("align-items: start");
		expect(styles).toContain("align-self: start");
		expect(styles).toContain("grid-row: 2");
		expect(styles).toContain("grid-column: 1 / -1");
		expect(styles).toContain("inline-size: 100%");
	});

	it("only activates script elements when allow-script is enabled", async () => {
		const parser = new TpAsciidocParser();
		const source =
			"[adocviewer%allow-script]\n....\n++++\n<script>window.viewerTest = true;</script>\n++++\n....";
		const root = document.createElement("div");
		root.innerHTML = await parser.render(source);

		await renderAdocViewers(root, { parser });

		expect(
			root
				.querySelector(".tp-adocviewer-output script")
				?.getAttribute("data-adocviewer-executed"),
		).toBe("true");
		expect(
			root.querySelector(".tp-adocviewer-output script")?.textContent,
		).toContain("{\nwindow.viewerTest = true;\n}");
	});

	it("updates the viewer layout from the layout selector", async () => {
		const parser = new TpAsciidocParser();
		const root = document.createElement("div");
		root.innerHTML = await parser.render(
			"[adocviewer]\n....\nA paragraph.\n....",
		);

		await renderAdocViewers(root, { parser });

		const viewer = root.querySelector<HTMLElement>(".tp-adocviewer");
		const layout = root.querySelector<HTMLSelectElement>(
			".tp-adocviewer-layout",
		);
		expect(viewer).not.toBeNull();
		expect(layout).not.toBeNull();

		if (!viewer || !layout) return;

		for (const value of ["source", "output", "both"] as const) {
			layout.value = value;
			layout.dispatchEvent(new Event("change"));
			expect(viewer.dataset.adocviewerLayout).toBe(value);
		}
	});

	it("selects and renders titled AsciiDoc examples", async () => {
		const parser = new TpAsciidocParser();
		const root = document.createElement("div");
		root.innerHTML = await parser.render(
			"[adocviewer]\n....\n.First example\n====\nFirst _content_.\n====\n\n.Second example\n====\nSecond *content*.\n====\n....",
		);

		await renderAdocViewers(root, { parser });

		const select = root.querySelector<HTMLSelectElement>(
			".tp-adocviewer-example",
		);
		expect(
			Array.from(select?.options ?? []).map((option) => option.textContent),
		).toEqual(["First example", "Second example"]);
		expect(
			root.querySelector(".tp-adocviewer-source-output code")?.textContent,
		).toBe("First _content_.");

		if (!select) return;
		select.value = "1";
		select.dispatchEvent(new Event("change"));
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(
			root.querySelector(".tp-adocviewer-source-output code")?.textContent,
		).toBe("Second *content*.");
		expect(root.querySelector(".tp-adocviewer-output")?.innerHTML).toBe(
			"<p>Second <strong>content</strong>.</p>",
		);
	});

	it("preserves declarative component scripts in titled examples", async () => {
		const parser = new TpAsciidocParser();
		const source = `[adocviewer%allow-script, label="tp-asciidoc"]
....
.Basic usage 1
====
[tp-asciidoc]
--
++++
<script type="tp/asciidoc">
  The custom HTML element \`tp-asciidoc\` renders its content from *AsciiDoc* code.
</script>
++++
--
====

.Basic usage 2
====
[tp-asciidoc]
--
++++
<script type="tp/asciidoc">
  The custom HTML element \`tp-asciidoc\` renders its content from *AsciiDoc* code.
</script>
++++
--
====
....`;
		const root = document.createElement("div");
		root.innerHTML = await parser.render(source);

		await renderAdocViewers(root, { parser });

		const output = root.querySelector(".tp-adocviewer-output");
		const script = output?.querySelector(
			'tp-asciidoc > script[type="tp/asciidoc"]',
		);
		expect(script?.textContent).toContain("The custom HTML element");
		expect(script?.getAttribute("data-adocviewer-executed")).toBeNull();
	});

	it("keeps a nested component example block inside a titled example", async () => {
		const parser = new TpAsciidocParser();
		const source = `[adocviewer%allow-script]
....
.Advanced example
====
[tp-asciidoc]
--
[script,type="tp/asciidoc"]
------
= Document Title
:showtitle:
:toc:

Preamble.

== Section title

Content.

.Nested example
====
Nested content.
====
------
--
====

.Second example
====
Second content.
====
....`;
		const root = document.createElement("div");
		root.innerHTML = await parser.render(source);

		await renderAdocViewers(root, { parser });

		const exampleSource = root.querySelector(
			".tp-adocviewer-source-output code",
		)?.textContent;
		expect(exampleSource).toContain(":showtitle:\n:toc:\n\nPreamble.");
		expect(
			Array.from(
				root.querySelector<HTMLSelectElement>(".tp-adocviewer-example")
					?.options ?? [],
			).map((option) => option.textContent),
		).toEqual(["Advanced example", "Second example"]);
		expect(
			root.querySelector('tp-asciidoc > script[type="tp/asciidoc"]')
				?.textContent,
		).toContain(":showtitle:\n:toc:\n\nPreamble.");
	});
});
