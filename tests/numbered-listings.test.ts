import { expect, it } from "vitest";
import { TpAsciidocParser } from "../src/parser.js";

it("renders native line numbering without modifying literal code", async () => {
	const parser = new TpAsciidocParser();
	const html = await parser.render(
		'[source,javascript,linenums,start=20]\n----\nconst x = "<tag>";\nconsole.log(x);\n----',
	);
	expect(html).toContain('line-number-start="20"');
	expect(html).toContain('language="javascript"');
	expect(html).toContain(
		'value="const x = &quot;&lt;tag&gt;&quot;;\nconsole.log(x);"',
	);
	expect(html).toContain("readonly line-numbers");
});

it("keeps unnumbered source as pre/code", async () => {
	const html = await new TpAsciidocParser().render(
		"[source,javascript]\n----\nlet n = 1;\n----",
	);
	expect(html).toContain("<pre");
	expect(html).toContain("<code");
	expect(html).not.toContain("tp-code-editor");
});
