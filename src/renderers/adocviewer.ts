import hljs from "highlight.js/lib/core";
import asciidocLanguage from "highlight.js/lib/languages/asciidoc";
import xmlLanguage from "highlight.js/lib/languages/xml";

import { TpAsciidocParser } from "../parser.js";

hljs.registerLanguage("asciidoc", asciidocLanguage);
hljs.registerLanguage("html", xmlLanguage);

export type AdocViewerRuntimeOptions = {
	parser?: TpAsciidocParser;
};

type AdocViewerExample = {
	label: string;
	source: string;
};

const STYLE_ID = "tp-adocviewer-styles";
const loadedScriptSources = new Map<string, Promise<void>>();
const CSS = `
.tp-adocviewer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 0.5rem;
  margin-block: 1rem;
  overflow: visible;
  align-items: start;
}

.tp-adocviewer-toolbar {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  align-items: end;
  margin-block-end: 0;
}

.tp-adocviewer-toolbar label,
.tp-adocviewer-start-controls label {
  display: grid;
  gap: 0.15rem;
  margin: 0;
}

.tp-adocviewer-toolbar select,
.tp-adocviewer-start-controls select {
  width: 100%;
  height: 2.25rem;
  box-sizing: border-box;
}

.tp-adocviewer-start,
.tp-adocviewer-end,
.tp-adocviewer-source-output,
.tp-adocviewer-output {
  min-inline-size: 0;
  max-inline-size: 100%;
  box-sizing: border-box;
}

.tp-adocviewer-start,
.tp-adocviewer-end {
  grid-row: 2;
  align-self: start;
}

.tp-adocviewer-start {
  display: grid;
  gap: 0.5rem;
  align-content: start;
  border: 1px solid #d0d7de;
  border-radius: 0.75rem;
  background: #fff;
  overflow: hidden;
  padding: 0.5rem;
}

.tp-adocviewer-start-controls:empty {
  display: none;
}

.tp-adocviewer-end {
  display: grid;
  gap: 0.5rem;
  align-content: start;
  border: 1px solid #d0d7de;
  border-radius: 0.75rem;
  background: #fff;
  overflow: hidden;
  padding: 0.5rem;
  & section {
    margin: 0;
  }
}

.tp-adocviewer pre {
  max-inline-size: 100%;
  margin: 0;
  overflow: auto;
  padding: 0;
  border-radius: 0.75rem;
}

.tp-adocviewer pre,
.tp-adocviewer code {
  white-space: pre;
}

.tp-adocviewer pre code {
  display: block;
  min-inline-size: max-content;
  white-space: inherit;
}

.tp-adocviewer-output > pre,
.tp-adocviewer-output pre {
  max-block-size: none;
  block-size: auto;
  height: auto;
}

.tp-adocviewer[data-adocviewer-layout='source'] {
  grid-template-columns: 1fr;
}

.tp-adocviewer[data-adocviewer-layout='source'] .tp-adocviewer-end {
  display: none;
}

.tp-adocviewer[data-adocviewer-layout='source'] .tp-adocviewer-start {
  grid-column: 1 / -1;
  inline-size: 100%;
}

.tp-adocviewer[data-adocviewer-layout='output'] {
  grid-template-columns: 1fr;
}

.tp-adocviewer[data-adocviewer-layout='output'] .tp-adocviewer-start {
  display: none;
}

.tp-adocviewer[data-adocviewer-layout='output'] .tp-adocviewer-end {
  grid-column: 1 / -1;
  inline-size: 100%;
}

@media (max-width: 60rem) {
  .tp-adocviewer {
    grid-template-columns: 1fr;
  }

  .tp-adocviewer-toolbar {
    grid-template-columns: 1fr;
  }
}
`;

/** Hydrate all adocviewer placeholders below a browser DOM root. */
export async function renderAdocViewers(
	root: ParentNode,
	options: AdocViewerRuntimeOptions = {},
): Promise<void> {
	ensureStyles(root);
	const parser = options.parser ?? new TpAsciidocParser();

	for (const candidate of root.querySelectorAll(".tp-adocviewer")) {
		if (candidate instanceof HTMLElement) {
			await hydrate(candidate, parser);
		}
	}
}

async function hydrate(
	element: HTMLElement,
	parser: TpAsciidocParser,
): Promise<void> {
	if (element.dataset.adocviewerRendered === "true") return;

	const template = element.querySelector(".tp-adocviewer-source");
	const startPane = element.querySelector(".tp-adocviewer-start");
	const startControls = element.querySelector(".tp-adocviewer-start-controls");
	const sourcePane = element.querySelector(".tp-adocviewer-source-output");
	const outputPane = element.querySelector(".tp-adocviewer-output");
	const layoutSelect = element.querySelector(".tp-adocviewer-layout");
	const modeSelect = element.querySelector(".tp-adocviewer-mode");

	if (
		!(template instanceof HTMLTemplateElement) ||
		!(startPane instanceof HTMLElement) ||
		!(outputPane instanceof HTMLElement) ||
		!(layoutSelect instanceof HTMLSelectElement) ||
		!(modeSelect instanceof HTMLSelectElement)
	) {
		return;
	}

	element.dataset.adocviewerRendered = "true";
	const source = template.content.textContent ?? "";
	const allowScript = element.dataset.adocviewerAllowScript === "true";
	const sourceContainer =
		sourcePane instanceof HTMLElement ? sourcePane : startPane;
	const controlsContainer =
		startControls instanceof HTMLElement ? startControls : startPane;
	const examples = extractExamples(source);
	let currentExample = examples[0] ?? { label: "Example", source };
	const exampleSelect =
		examples.length > 1 ? createExampleSelect(examples) : null;

	if (exampleSelect) {
		controlsContainer.append(exampleSelect);
		exampleSelect.addEventListener("change", () => {
			const selected = examples[Number(exampleSelect.value)];
			if (selected) {
				currentExample = selected;
				void update();
			}
		});
	}

	const updateLayout = (): void => {
		element.dataset.adocviewerLayout = readLayout(layoutSelect.value);
	};
	const update = async (): Promise<void> => {
		sourceContainer.replaceChildren(
			createCodeBlock(currentExample.source, "asciidoc"),
		);
		const html = await parser.render(currentExample.source);
		if (modeSelect.value === "html") {
			outputPane.replaceChildren(createCodeBlock(html, "html"));
		} else {
			outputPane.innerHTML = html;
			if (allowScript) await executeScripts(outputPane);
		}
	};

	layoutSelect.addEventListener("change", updateLayout);
	modeSelect.addEventListener("change", () => {
		void update();
	});

	updateLayout();
	await update();
}

function extractExamples(source: string): AdocViewerExample[] {
	const lines = source.split("\n");
	const examples: AdocViewerExample[] = [];
	let index = 0;

	while (index < lines.length - 1) {
		const title = lines[index]?.match(/^\.([^.].*)$/)?.[1]?.trim();
		const delimiter = lines[index + 1]?.match(/^(={4,})\s*$/)?.[1];

		if (!title || !delimiter) {
			index += 1;
			continue;
		}

		let end = index + 2;
		let depth = 1;
		while (end < lines.length && depth > 0) {
			if (lines[end]?.trim() === delimiter) {
				depth += isNestedExampleOpening(lines, end) ? 1 : -1;
			}
			if (depth > 0) end += 1;
		}
		if (end === lines.length) {
			index += 1;
			continue;
		}

		examples.push({
			label: title,
			source: lines.slice(index + 2, end).join("\n"),
		});
		index = end + 1;
	}

	return examples.length > 0 ? examples : [{ label: "Example", source }];
}

function isNestedExampleOpening(
	lines: readonly string[],
	delimiterIndex: number,
): boolean {
	let previousIndex = delimiterIndex - 1;
	while (previousIndex >= 0 && lines[previousIndex]?.trim() === "")
		previousIndex -= 1;
	const previousLine = lines[previousIndex]?.trim() ?? "";
	return /^\[[^\]]+\]$/.test(previousLine) || /^\.[^.].*/.test(previousLine);
}

function createExampleSelect(
	examples: readonly AdocViewerExample[],
): HTMLSelectElement {
	const select = document.createElement("select");
	select.className = "tp-adocviewer-example";
	select.setAttribute("aria-label", "Example");

	for (const [index, example] of examples.entries()) {
		const option = document.createElement("option");
		option.value = String(index);
		option.textContent = example.label;
		select.append(option);
	}

	return select;
}

async function executeScripts(root: ParentNode): Promise<void> {
	for (const previous of root.querySelectorAll("script")) {
		if (previous.type.trim().toLowerCase().startsWith("tp/")) continue;

		const source = previous.src;
		if (
			source &&
			previous.dataset.tpAsciidocAsset === "mathjax" &&
			(
				globalThis as typeof globalThis & {
					MathJax?: { startup?: { promise?: Promise<unknown> } };
				}
			).MathJax?.startup?.promise
		) {
			previous.remove();
			continue;
		}
		if (source && loadedScriptSources.has(source)) {
			previous.remove();
			await loadedScriptSources.get(source);
			continue;
		}

		const script = document.createElement("script");
		for (const attribute of previous.attributes) {
			script.setAttribute(attribute.name, attribute.value);
		}
		script.dataset.adocviewerExecuted = "true";
		script.textContent = scopeScriptContent(previous);
		const loaded = source ? waitForScript(script) : Promise.resolve();
		if (source) loadedScriptSources.set(source, loaded);
		previous.replaceWith(script);
		await loaded;
	}

	await typesetDynamicContent(root);
}

function waitForScript(script: HTMLScriptElement): Promise<void> {
	return new Promise((resolve) => {
		script.addEventListener("load", () => resolve(), { once: true });
		script.addEventListener("error", () => resolve(), { once: true });
	});
}

async function typesetDynamicContent(root: ParentNode): Promise<void> {
	const runtime = globalThis as typeof globalThis & {
		hljs?: { highlightAll: () => void };
		MathJax?: {
			startup?: { promise?: Promise<unknown> };
			typesetPromise?: (roots: ParentNode[]) => Promise<unknown>;
		};
	};

	runtime.hljs?.highlightAll();
	if (runtime.MathJax?.typesetPromise) {
		await runtime.MathJax.startup?.promise;
		await runtime.MathJax.typesetPromise([root]);
	}
}

function scopeScriptContent(script: HTMLScriptElement): string {
	const content = script.textContent ?? "";
	const type = script.type.trim().toLowerCase();
	const isClassicScript =
		!script.src && (type === "" || type === "text/javascript");

	return isClassicScript ? `\n{\n${content}\n}\n` : content;
}

function createCodeBlock(source: string, language: string): HTMLElement {
	const pre = document.createElement("pre");
	const code = document.createElement("code");
	code.className = `language-${language}`;
	code.textContent = source;
	hljs.highlightElement(code);
	pre.append(code);
	return pre;
}

function readLayout(value: string): "both" | "source" | "output" {
	return value === "source" || value === "output" ? value : "both";
}

function ensureStyles(root: ParentNode): void {
	const documentNode = root instanceof Document ? root : root.ownerDocument;
	if (!documentNode || documentNode.getElementById(STYLE_ID)) return;

	const style = documentNode.createElement("style");
	style.id = STYLE_ID;
	style.textContent = CSS;
	documentNode.head.append(style);
}
