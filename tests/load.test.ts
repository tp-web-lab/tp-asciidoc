import { afterEach, describe, expect, it, vi } from "vitest";
import {
	loadAndConvert,
	loadAndParse,
	TpAsciidocParser,
} from "../src/asciidoc.js";

describe("loadAndParse and loadAndConvert", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("accepts URL objects and passes through attributes", async () => {
		const url = new URL("https://example.org/guide.adoc");
		const fetch = vi.fn(
			async () => new Response("= Guide\n\nHello, *{name}*!"),
		);
		vi.stubGlobal("fetch", fetch);
		const options = { attributes: { name: "Ada" } };
		expect((await loadAndParse(url, options)).getTitle()).toBe("Guide");
		expect(await loadAndConvert(url, options)).toBe(
			"<p>Hello, <strong>Ada</strong>!</p>",
		);
		expect(fetch).toHaveBeenCalledWith(url);
	});

	it("uses the final response directory unless the caller supplied a base", async () => {
		vi.stubGlobal("fetch", async () => ({
			ok: true,
			url: "https://example.org/guide/start.adoc?lang=en",
			text: async () => "Text",
		}));
		const parser = new TpAsciidocParser();
		const convert = vi.spyOn(parser, "convert");
		await parser.loadAndConvert("./start.adoc");
		expect(convert).toHaveBeenCalledWith("Text", {
			base_dir: "https://example.org/guide",
		});
		expect(parser.options).toEqual({});
		const options = { base_dir: "https://example.org/other" };
		await parser.loadAndConvert("./start.adoc", options);
		expect(convert).toHaveBeenLastCalledWith("Text", options);
		parser.configure({ attributes: { name: "Ada" } });
		expect(
			(await parser.loadAndParse("./start.adoc")).getAttribute("name"),
		).toBe("Ada");
	});

	it("reports HTTP errors before parsing the response body", async () => {
		vi.stubGlobal(
			"fetch",
			async () => new Response("Missing", { status: 404 }),
		);
		for (const load of [loadAndParse, loadAndConvert])
			await expect(load("missing.adoc")).rejects.toThrow(
				"missing.adoc (HTTP 404)",
			);
	});
});
