import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { convert, Html5Converter } from "@asciidoctor/core";

import { SemanticHtml5Converter } from "../dist/converter.js";

type Example = {
	name: string;
	source: string;
	standalone?: boolean;
};

const examples: readonly Example[] = [
	{
		name: "document",
		source: "= Document title\n:stylesheet!:\n\nA paragraph.",
		standalone: true,
	},
	{ name: "embedded", source: "= Document title\n\nA paragraph." },
	{
		name: "outline",
		source: ":toc:\n\n== First section\n\n=== Child section\n\nContent.",
	},
	{ name: "section", source: "== Section title\n\nSection content." },
	{ name: "admonition", source: "NOTE: Pay attention." },
	{ name: "audio", source: ".Audio title\naudio::sound.mp3[controls]" },
	{
		name: "colist",
		source:
			'[source,javascript]\n----\nconsole.log("hello") // <1>\n----\n<1> A callout.',
	},
	{ name: "dlist", source: "Term:: Definition" },
	{ name: "example", source: ".Example title\n====\nExample content.\n====" },
	{
		name: "floating-title",
		source: "[discrete]\n== Floating title\n\nContent.",
	},
	{ name: "image", source: ".Image title\nimage::photo.png[Alternative text]" },
	{
		name: "listing",
		source: ".Code title\n[source,typescript]\n----\nconst answer = 42;\n----",
	},
	{
		name: "literal",
		source: ".Literal title\n[literal]\n--\nLiteral <content>\n--",
	},
	{ name: "stem", source: ".Equation\n[stem]\n++++\nx^2 + y^2\n++++" },
	{ name: "olist", source: ". First\n. Second" },
	{ name: "open", source: ".Open title\n--\nOpen block content.\n--" },
	{ name: "page_break", source: "Before\n\n<<<\n\nAfter" },
	{ name: "paragraph", source: "[#intro.lead]\nHello, _Asciidoctor_." },
	{
		name: "preamble",
		source:
			"= Document title\n\nPreamble content.\n\n== Section\n\nSection content.",
	},
	{
		name: "quote",
		source: "[quote, Ada Lovelace, Notes]\n____\nQuoted text.\n____",
	},
	{ name: "thematic_break", source: "Before\n\n'''\n\nAfter" },
	{ name: "sidebar", source: ".Sidebar title\n****\nSidebar content.\n****" },
	{
		name: "table",
		source: ".Table title\n|===\n|Name |Value\n\n|Answer\n|42\n|===",
	},
	{
		name: "toc",
		source: ":toc: macro\n\n== Section\n\ntoc::[]\n\n=== Child\n\nContent.",
	},
	{ name: "ulist", source: "* First\n* Second" },
	{
		name: "verse",
		source: "[verse, Author, Work]\n____\nA verse line\nAnother line\n____",
	},
	{ name: "video", source: ".Video title\nvideo::movie.mp4[640,360]" },
	{ name: "inline_anchor", source: "Visit https://example.com[Example]." },
	{ name: "inline_break", source: "First line +\nSecond line." },
	{ name: "inline_button", source: "Press btn:[Save]." },
	{
		name: "inline_callout",
		source: "[source]\n----\ncommand <1>\n----\n<1> Explanation.",
	},
	{ name: "inline_footnote", source: "A statement.footnote:[A footnote.]" },
	{ name: "inline_image", source: "An image:icon.png[Icon] inline." },
	{ name: "inline_indexterm", source: "An indexed ((term))." },
	{ name: "inline_kbd", source: "Press kbd:[Ctrl+C]." },
	{ name: "inline_menu", source: "Choose menu:File[Open]." },
	{
		name: "inline_quoted",
		source:
			"A *strong*, _emphasized_, `monospaced`, #marked#, ^superscript^ and ~subscript~ text.",
	},
];

async function render(
	example: Example,
	converter: Html5Converter,
): Promise<string> {
	const output = await convert(example.source, {
		embedded: !example.standalone,
		header_footer: example.standalone ?? false,
		safe: "safe",
		converter,
	});

	if (typeof output !== "string") {
		throw new TypeError(`Conversion of "${example.name}" did not return HTML.`);
	}

	return output;
}

function sourceBlock(language: string, content: string): string {
	const escapedContent = content.replaceAll("|", "pass:[&#124;]");

	return `[source,${language},subs="specialchars,macros"]\n....\n${escapedContent}\n....`;
}

async function createComparison(): Promise<string> {
	const rows = await Promise.all(
		examples.map(async (example) => {
			const [nativeHtml, semanticHtml] = await Promise.all([
				render(example, new Html5Converter("html5")),
				render(example, new SemanticHtml5Converter()),
			]);

			const label = `*${example.name}*\n\n${sourceBlock("asciidoc", example.source)}`;
			return [
				`a| ${label}`,
				`a| ${sourceBlock("html", nativeHtml)}`,
				`a| ${sourceBlock("html", semanticHtml)}`,
			].join("\n");
		}),
	);

	return `= Asciidoctor.js v4 — comparaison des convertisseurs
:toc:
:toclevels: 2

Ce document est généré par \`scripts/compare.ts\`.
Chaque ligne utilise le même source AsciiDoc avec les deux convertisseurs.

[cols="1,2,2",options="header"]
|===
| Nœud
| Html5Converter
| SemanticHtml5Converter

${rows.join("\n\n")}
|===
`;
}

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(
	process.argv[2] ?? resolve(scriptDirectory, "compare.adoc"),
);
const comparison = await createComparison();

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, comparison, "utf8");

console.log(`Comparison written to ${outputPath} (${examples.length} nodes).`);
