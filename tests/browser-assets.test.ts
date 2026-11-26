import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TpAsciidocParser } from "../src/parser.js";

describe("browser assets postprocessor", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("loads Highlight.js for source blocks", async () => {
		const html = await new TpAsciidocParser().render(
			"[source,javascript]\n----\nconst answer = 42;\n----",
		);

		expect(html).toContain("highlight.js/11.11.1/highlight.min.js");
		expect(html).not.toContain('rel="stylesheet"');
		expect(html).toContain("hljs?.highlightAll()");
		expect(html).not.toContain("MathJax.js");
	});

	it("executes generated asset notifications only once", async () => {
		const html = await new TpAsciidocParser().render(
			"[source,js]\n----\n1\n----\n\nstem:[x]",
		);
		const info = vi.fn();
		const context = {
			console: { info },
			hljs: { versionString: "11.11.1", highlightAll: vi.fn() },
			MathJax: { version: "4.1.3", startup: { promise: Promise.resolve() } },
		};
		expect(html).not.toMatch(/\sonload=/);
		const handlers = [
			...html.matchAll(
				/<script data-tp-asciidoc-asset="[^"]+">([\s\S]*?)<\/script>/g,
			),
		].map((match) => match[1] ?? "");
		expect(handlers).toHaveLength(3);
		for (const handler of handlers) {
			runInNewContext(handler, context);
			runInNewContext(handler, context);
		}
		await Promise.resolve();
		expect(info.mock.calls).toEqual([
			["[tp-highlightjs] Highlight.js 11.11.1 loaded."],
			["[tp-mathjax] MathJax 4.1.3 loaded (SVG)."],
		]);
	});

	it("attaches load listeners when external tools are not loaded yet", async () => {
		const html = await new TpAsciidocParser().render(
			"[source,js]\n----\n1\n----\n\nstem:[x]",
		);
		const listeners: Array<() => void> = [];
		const addEventListener = vi.fn((_event: string, callback: () => void) =>
			listeners.push(callback),
		);
		const info = vi.fn();
		const context = {
			console: { info },
			document: {
				currentScript: { previousElementSibling: { addEventListener } },
			},
		};
		for (const match of html.matchAll(
			/<script data-tp-asciidoc-asset="[^"]+">([\s\S]*?)<\/script>/g,
		)) {
			runInNewContext(match[1] ?? "", context);
		}
		expect(addEventListener).toHaveBeenCalledTimes(2);
		expect(addEventListener).toHaveBeenCalledWith(
			"load",
			expect.any(Function),
			{ once: true },
		);
		Object.assign(context, {
			hljs: { versionString: "11", highlightAll: vi.fn() },
			MathJax: { version: "4", startup: { promise: Promise.resolve() } },
		});
		for (const listener of listeners) listener();
		await Promise.resolve();
		expect(info).toHaveBeenCalledTimes(2);
	});

	it.each([
		"[stem]\n++++\nx^2\n++++",
		"[latexmath]\n++++\nx^2\n++++",
		"[asciimath]\n++++\nx^2\n++++",
		"stem:[x^2]",
		"latexmath:[x^2]",
		"asciimath:[x^2]",
	])("loads MathJax for %s", async (source) => {
		const html = await new TpAsciidocParser().render(source);

		expect(html).toContain("mathjax@4/tex-svg.js");
		expect(html).toContain('"input/asciimath"');
		expect(html).toContain('fontCache: "local"');
		expect(html).not.toContain("MathJax.Hub");
		expect(html).toContain('inlineMath: [["\\\\(", "\\\\)"]]');
		expect(html).toContain('delimiters: [["\\\\$", "\\\\$"],');
		expect(html).not.toContain("highlight.min.js");
	});

	it("does not load browser assets for ordinary content", async () => {
		const html = await new TpAsciidocParser().render("A paragraph.");

		expect(html).not.toContain("data-tp-asciidoc-asset");
	});

	it("configures v4 while preserving a running shared instance", async () => {
		const html = await new TpAsciidocParser().render("asciimath:[x^2]");
		const configuration = html.match(
			/<script data-tp-asciidoc-asset="mathjax">([\s\S]*?)<\/script>/,
		)?.[1];
		if (!configuration) throw new Error("Missing MathJax configuration");
		const context: {
			MathJax?: {
				asciimath?: { delimiters: string[][] };
				tex?: { processEscapes: boolean };
				startup?: { promise: Promise<void> };
			};
		} = {};
		runInNewContext(configuration, context);
		expect(context.MathJax?.asciimath?.delimiters).toEqual([
			["\\$", "\\$"],
			["`", "`"],
		]);
		// TeX must not consume AsciiDoc’s \$ delimiters before AsciiMath.
		expect(context.MathJax?.tex?.processEscapes).toBe(false);
		const running = { startup: { promise: Promise.resolve() } };
		context.MathJax = running;
		runInNewContext(configuration, context);
		expect(context.MathJax).toBe(running);
	});

	it("loads browser assets required by included content", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(
				async () =>
					new Response(`[source,typescript]
----
const answer: number = 42;
----

An equation: stem:[x^2].`),
			),
		);

		const html = await new TpAsciidocParser().render(
			"include::advanced-example.adoc[]",
			{
				safe: "safe",
				base_dir: "https://example.test/docs",
				attributes: { "allow-uri-read": "" },
			},
		);

		expect(html).toContain("highlight.js/11.11.1/highlight.min.js");
		expect(html).not.toContain('rel="stylesheet"');
		expect(html).toContain("mathjax@4/tex-svg.js");
	});
});
