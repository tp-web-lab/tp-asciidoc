import { expect, it } from "vitest";
import { TpAsciidocParser } from "../src/parser.js";

it("renders three attributed span levels with native formatting", async () => {
	const html = await new TpAsciidocParser().render(
		'[lang="en",data-depth="1"]###Outer [lang="de",data-depth="2"]##inner [lang="es",data-depth="3"]#*deep*# end##.###',
	);
	expect(html).toContain(
		'<span lang="en" data-depth="1">Outer <span lang="de" data-depth="2">inner <span lang="es" data-depth="3"><strong>deep</strong></span> end</span>.</span>',
	);
	expect(html).not.toContain("TPNESTEDSPAN");
});
it("keeps deep-span syntax literal in code and escaped text", async () => {
	const parser = new TpAsciidocParser();
	const code = '[lang="en"]###literal###';
	const html = await parser.render(
		`----\n${code}\n----\n\n\`${code}\`\n\n\\${code}`,
	);
	expect(html).not.toContain('<span lang="en">');
	expect(html).toContain("###literal###");
	const nested = await parser.render('[lang="en"]###Before `code` after###');
	expect(nested).toContain("<code>code</code>");
	expect(nested).not.toContain("TPNESTEDSPAN");
});

it("keeps French nonbreaking quotation spaces and nested attributes", async () => {
	const html = await new TpAsciidocParser().render(
		'[lang="fr",data-tp-quotation="outer"]###«\u00a0Texte [lang="fr",data-tp-quotation="inner"]##“dans [lang="fr",data-tp-quotation="outer"]#«\u00a0profond\u00a0»#”##.\u00a0»###',
	);
	expect(html.match(/data-tp-quotation=/g)).toHaveLength(3);
});
