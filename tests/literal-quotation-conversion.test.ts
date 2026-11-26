import { expect, it } from "vitest";
import { TpAsciidocParser } from "../src/parser.js";

it("preserves explicit literal tails without adding a language", async () => {
	const html = await new TpAsciidocParser().render(
		'[literal-tail="%0A%0A"]\n....\n  <tag>\n....',
	);
	expect(html).toContain("  &lt;tag&gt;\n\n</code>");
});
it("keeps an unattributed quotation semantic and avoids duplicating its role", async () => {
	const html = await new TpAsciidocParser().render(
		'[quote,role="tp-quotation"]\n____\nFirst.\n\nSecond.\n____',
	);
	expect(html).toContain('<blockquote class="tp-quotation">');
	expect(html).not.toContain("<figure");
	const attributed = await new TpAsciidocParser().render(
		"[quote,Author]\n____\nQuoted.\n____",
	);
	expect(attributed).toContain("<figure");
	expect(attributed).toContain("Author");
});

it("preserves empty attributed inline spans without their placeholder", async () => {
	const html = await new TpAsciidocParser().render(
		'Word[id="occurrence",data-example="index",tp-empty=true]##empty##.',
	);
	expect(html).toContain('<span id="occurrence" data-example="index"></span>');
	expect(html).not.toContain("tp-empty");
	expect(html).not.toContain("empty");
});
