// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { convert, TpAdocViewer } from "../src/asciidoc.js";
import { TpAsciidocParser } from "../src/parser.js";
import { renderAdocViewers } from "../src/renderers/adocviewer.js";

describe("adocviewer browser renderer", () => {
	it("registers the public HTML element without a conversion call", async () => {
		expect(customElements.get("tp-adocviewer")).toBe(TpAdocViewer);
		const root = document.createElement("main");
		root.innerHTML = `<tp-adocviewer layout="output"><script type="text/asciidoc">
Hello, *Ada*!
</script></tp-adocviewer>`;
		const viewer = root.querySelector("tp-adocviewer");
		document.body.append(root);
		try {
			expect(viewer).toBeInstanceOf(TpAdocViewer);
			await vi.waitFor(() =>
				expect(
					viewer?.querySelector(".tp-adocviewer-output strong")?.textContent,
				).toBe("Ada"),
			);
			expect(viewer?.dataset.adocviewerLayout).toBe("output");
			expect(viewer?.querySelectorAll(".tp-adocviewer-toolbar")).toHaveLength(
				1,
			);
		} finally {
			root.remove();
		}
	});

	it("accepts direct text and gives the value attribute priority", async () => {
		const root = document.createElement("main");
		root.innerHTML =
			'<tp-adocviewer>*Hello*</tp-adocviewer><tp-adocviewer value="*Ada*">ignored</tp-adocviewer>';
		await renderAdocViewers(root);
		expect(
			Array.from(
				root.querySelectorAll(".tp-adocviewer-output strong"),
				(node) => node.textContent,
			),
		).toEqual(["Hello", "Ada"]);
	});

	it("starts a viewer on insertion with convert alone and keeps controls active", async () => {
		const root = document.createElement("main");
		root.innerHTML = await convert("[adocviewer]\n----\nHello *world*!\n----");
		document.body.append(root);
		try {
			const output = root.querySelector(".tp-adocviewer-output");
			await vi.waitFor(() =>
				expect(output?.innerHTML).toBe("<p>Hello <strong>world</strong>!</p>"),
			);
			expect(
				root.querySelector(
					".tp-adocviewer-source-output pre.tp-dark > code.hljs .hljs-strong",
				),
			).not.toBeNull();
			const styles = document.getElementById(
				"tp-adocviewer-styles",
			)?.textContent;
			expect(styles).toContain(".hljs-name");
			expect(styles).toContain(".hljs-bullet");
			const mode = root.querySelector<HTMLSelectElement>(".tp-adocviewer-mode");
			if (!mode) throw new Error("Missing output mode selector");
			mode.value = "html";
			mode.dispatchEvent(new Event("change"));
			await vi.waitFor(() =>
				expect(output?.querySelector("code")?.textContent).toBe(
					"<p>Hello <strong>world</strong>!</p>",
				),
			);
			expect(
				output?.querySelector("pre.tp-dark > code.hljs .hljs-name")
					?.textContent,
			).toBe("p");
			const code = output?.firstChild;
			root.remove();
			document.body.append(root);
			await renderAdocViewers(root);
			expect(output?.firstChild).toBe(code);
		} finally {
			root.remove();
		}
	});

	it("uses an explicitly supplied parser once for every connected viewer", async () => {
		const parser = new TpAsciidocParser();
		const render = vi.spyOn(parser, "convert");
		const root = document.createElement("main");
		const source = "[adocviewer]\n----\nHello\n----";
		document.body.append(root);
		try {
			root.innerHTML = await convert([source, source].join("\n\n"));
			await renderAdocViewers(root, { parser });
			expect(render).toHaveBeenCalledTimes(2);
			expect(root.querySelectorAll(".tp-adocviewer-output p")).toHaveLength(2);
		} finally {
			root.remove();
		}
	});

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
			root.querySelector(
				".tp-adocviewer-source-output pre.tp-dark > code.hljs .hljs-emphasis",
			),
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

	it("highlights rendered listings without styling inline code", async () => {
		const root = document.createElement("div");
		root.innerHTML = await convert(
			"[adocviewer]\n....\nInline `example`.\n\n[source,javascript]\n----\nconst x = 1;\n----\n....",
		);
		await renderAdocViewers(root);
		const output = root.querySelector(".tp-adocviewer-output");
		expect(
			output?.querySelector("pre.tp-dark > code.hljs .hljs-keyword")
				?.textContent,
		).toBe("const");
		expect(output?.querySelector("p code")?.textContent).toBe("example");
		expect(
			document.getElementById("tp-adocviewer-styles")?.textContent,
		).toContain(".tp-adocviewer pre.tp-dark > code");
	});

	it.each([
		["", false],
		["allow-script", true],
		['allow-script=""', true],
		['allow-script="false"', true],
		["data-adocviewer-allow-script", true],
		['data-adocviewer-allow-script="true"', true],
		['data-adocviewer-allow-script="false"', false],
	] as const)(
		"handles script activation for HTML attributes %s",
		async (attrs, enabled) => {
			const root = document.createElement("main");
			root.innerHTML = `<tp-adocviewer ${attrs}></tp-adocviewer>`;
			root.firstElementChild?.setAttribute(
				"value",
				"++++\n<script>void 0</script>\n++++",
			);
			await renderAdocViewers(root);
			const script = root.querySelector(".tp-adocviewer-output script");
			expect(script?.hasAttribute("data-adocviewer-executed")).toBe(enabled);
		},
	);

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

	it("switches between lists inside nested example delimiters", async () => {
		const root = document.createElement("div");
		root.innerHTML = await convert(`[adocviewer]
====
.Unordered list
=====
* Apples
* Pears
=====

.Ordered list
=====
. Apples
. Pears
=====
====`);
		await renderAdocViewers(root);
		const select = root.querySelector<HTMLSelectElement>(
			".tp-adocviewer-example",
		);
		if (!select) throw new Error("Missing example selector");
		expect(Array.from(select.options, (option) => option.textContent)).toEqual([
			"Unordered list",
			"Ordered list",
		]);
		expect(root.querySelectorAll(".tp-adocviewer-output ul li")).toHaveLength(
			2,
		);
		select.value = "1";
		select.dispatchEvent(new Event("change"));
		await vi.waitFor(() =>
			expect(root.querySelectorAll(".tp-adocviewer-output ol li")).toHaveLength(
				2,
			),
		);
		expect(
			root.querySelector(".tp-adocviewer-source-output")?.textContent,
		).toContain(". Apples");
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

it("passes the readonly option through to the AsciiDoc viewer", async () => {
	const root = document.createElement("div");
	root.innerHTML = await new TpAsciidocParser().render(
		"[adocviewer%readonly]\n====\nHello\n====",
	);
	expect(root.querySelector("tp-adocviewer")?.hasAttribute("readonly")).toBe(
		true,
	);
});
