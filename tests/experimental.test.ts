import { describe, expect, it } from "vitest";
import { convert, render, TpAsciidocParser } from "../src/asciidoc.js";

const source = "kbd:[Ctrl+T] menu:View[Zoom > Reset] btn:[OK]";

function expectUiMacros(html: string): void {
	expect(html).toContain("<kbd>Ctrl</kbd>");
	expect(html).toContain('class="menuseq"');
	expect(html).toContain('class="menuitem">Reset</b>');
	expect(html).toContain('class="button">OK</b>');
}

describe("default experimental attribute", () => {
	it("enables all UI macros in render, convert and parsed documents", async () => {
		const parser = new TpAsciidocParser();
		expectUiMacros(await parser.render(source));
		expectUiMacros(await parser.convert(source));
		expectUiMacros(await (await parser.parse(source)).convert());
		expectUiMacros(await render(source));
		expectUiMacros(await convert(source));
	});

	it.each([{ custom: "kept" }, ["custom=kept"], "custom=kept"])(
		"preserves attributes and defaults for %j",
		async (attributes) => {
			const parser = new TpAsciidocParser({ attributes });
			const html = await parser.render(`${source} {custom}`);
			expectUiMacros(html);
			expect(html).toContain("kept");
			expectUiMacros(await parser.render(source, { attributes }));
			parser.configure({ attributes });
			expectUiMacros(await parser.render(source));
		},
	);

	it("allows a document to disable the default", async () => {
		const parser = new TpAsciidocParser();
		const disabled = `:experimental!:\n\n${source}`;
		expect(await parser.render(disabled)).toContain("kbd:[Ctrl+T]");
		expect(await (await parser.parse(disabled)).convert()).toContain(
			"btn:[OK]",
		);
		expectUiMacros(await parser.render(source));
	});

	it.each([{ experimental: null }, ["experimental!"], "experimental!"])(
		"respects explicit disabling via %j",
		async (attributes) => {
			const parser = new TpAsciidocParser({ attributes });
			expect(await parser.render(source)).toContain("kbd:[Ctrl+T]");
			expect(
				await new TpAsciidocParser().render(source, { attributes }),
			).toContain("btn:[OK]");
		},
	);
});
