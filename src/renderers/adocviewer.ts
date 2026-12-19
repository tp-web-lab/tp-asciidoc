import hljs from "highlight.js/lib/core";
import asciidocLanguage from "highlight.js/lib/languages/asciidoc";
import xmlLanguage from "highlight.js/lib/languages/xml";
import darkTheme from "highlight.js/styles/github-dark.css?inline";

import { viewerContent } from "../extensions/adocviewer/adocviewer.js";
import { TpAsciidocParser } from "../parser.js";

hljs.registerLanguage("asciidoc", asciidocLanguage);
hljs.registerLanguage("html", xmlLanguage);

/** Settings for initializing viewers with {@link renderAdocViewers}. */
export type AdocViewerRuntimeOptions = {
	/** Parser to use for newly initialized viewers. Omit to use the built-in parser. */
	parser?: TpAsciidocParser;
};

/** One source snippet available in the viewer selector. */
type AdocViewerExample = {
	/** Title shown in the example selector. */
	label: string;
	/** AsciiDoc displayed and converted for this selection. */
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

/* Scope Highlight.js to the viewer, including standalone pages without TP styles. */
.tp-adocviewer pre.tp-dark {
  ${darkTheme}
}

.tp-adocviewer pre.tp-dark,
.tp-adocviewer pre.tp-dark > code {
  color-scheme: dark;
  background: #0d1117;
  color: #c9d1d9;
}

.tp-adocviewer pre.tp-dark > code {
  box-sizing: border-box;
  padding: 0.65rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  min-inline-size: 0;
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

const initializations = new WeakMap<HTMLElement, Promise<void>>();

// Keep the parser importable in Node.js, where there is no DOM.
const ViewerElement: typeof HTMLElement =
	globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

/**
 * Displays AsciiDoc source and its rendered HTML or HTML code in a browser.
 *
 * Importing `@tp/tp-asciidoc` registers `<tp-adocviewer>` without requiring
 * `@tp/tp-components`. The element reads its initial source from the `value`
 * attribute, a child `<script type="text/asciidoc">`, or its text content.
 * Use the script form to preserve literal HTML in the source.
 *
 * The optional `layout` attribute accepts `both` (default), `source` or `output`.
 * The boolean `allow-script` attribute enables scripts in rendered output.
 * Omit it to keep scripts inactive. Enable it only for trusted content.
 * The two menus change the layout and switch between rendered HTML and code.
 *
 * @example
 * ```html
 * <script type="module" src="https://cdn.jsdelivr.net/npm/@tp/tp-asciidoc@1.0.0/+esm"></script>
 * <tp-adocviewer layout="both">
 *   <script type="text/asciidoc">
 * Hello, *AsciiDoc*!
 *   </script>
 * </tp-adocviewer>
 * ```
 */
export class TpAdocViewer extends ViewerElement {
	/**
	 * Start the viewer once its source has been inserted into the page.
	 * @returns No value. Viewer initialization is scheduled in a microtask.
	 */
	public connectedCallback(): void {
		// Let the host supply its configured parser before automatic startup.
		queueMicrotask(() => {
			if (!this.isConnected || initializations.has(this)) return;
			ensureStyles(this);
			void initialize(this, new TpAsciidocParser()).catch((error) => {
				const output = this.querySelector(".tp-adocviewer-output");
				if (output) {
					output.setAttribute("role", "alert");
					output.textContent = String(error);
				}
			});
		});
	}
}

declare global {
	/** Associate the standalone viewer tag with its DOM class. */
	interface HTMLElementTagNameMap {
		/** Element returned when creating a standalone AsciiDoc viewer. */
		"tp-adocviewer": TpAdocViewer;
	}
}

/**
 * Register the standalone viewer in a browser.
 * @returns No value. Existing registrations are left unchanged.
 */
export function defineAdocViewer(): void {
	if (
		typeof customElements !== "undefined" &&
		!customElements.get("tp-adocviewer")
	)
		customElements.define("tp-adocviewer", TpAdocViewer);
}

/** Queue initialization after the preceding viewer and reuse pending work for the same element. */
function initialize(
	element: HTMLElement,
	parser: TpAsciidocParser,
	previous: Promise<void> = Promise.resolve(),
): Promise<void> {
	const existing = initializations.get(element);
	if (existing) return Promise.all([previous, existing]).then(() => {});
	const ready = previous.then(() => hydrate(element, parser));
	initializations.set(element, ready);
	return ready;
}

/**
 * Initialize viewers in document order and await any initialization already in progress.
 * @param root DOM subtree containing the viewers.
 * @param options Optional parser configuration for newly initialized elements.
 * @returns A promise that resolves when the initial previews are ready.
 */
export async function renderAdocViewers(
	root: ParentNode,
	options: AdocViewerRuntimeOptions = {},
): Promise<void> {
	ensureStyles(root);
	const parser = options.parser ?? new TpAsciidocParser();

	// Reserve every viewer synchronously, preserving document order for scripts.
	let ready = Promise.resolve();
	for (const candidate of root.querySelectorAll(
		"tp-adocviewer, .tp-adocviewer",
	)) {
		if (candidate instanceof HTMLElement) {
			ready = initialize(candidate, parser, ready);
		}
	}
	await ready;
}

/** Read the embedded source, build the controls and render the initial selection. */
async function hydrate(
	element: HTMLElement,
	parser: TpAsciidocParser,
): Promise<void> {
	if (
		element.localName === "tp-adocviewer" &&
		!element.querySelector(":scope > template.tp-adocviewer-source")
	) {
		const script = element.querySelector(
			':scope > script[type="text/asciidoc"], :scope > script[type="tp/asciidoc"]',
		);
		const source =
			element.getAttribute("value") ??
			(script ?? element).textContent?.trim() ??
			"";
		const layout = readLayout(element.getAttribute("layout") ?? "both");
		element.classList.add("tp-adocviewer");
		element.innerHTML = viewerContent(source, layout);
	}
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
	// Older converters emitted the strings "true" and "false" on every viewer.
	const legacy = element.getAttribute("data-adocviewer-allow-script");
	const allowScript =
		element.hasAttribute("allow-script") || legacy === "" || legacy === "true";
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

	/** Apply the selected pane visibility without converting the source again. */
	const updateLayout = (): void => {
		element.dataset.adocviewerLayout = readLayout(layoutSelect.value);
	};
	/** Refresh the source and display either HTML code or the rendered document. */
	const update = async (): Promise<void> => {
		sourceContainer.replaceChildren(
			createCodeBlock(currentExample.source, "asciidoc"),
		);
		const html = await parser.convert(currentExample.source);
		if (modeSelect.value === "html") {
			outputPane.replaceChildren(createCodeBlock(html, "html"));
		} else {
			outputPane.innerHTML = html;
			await highlightListings(outputPane);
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

/** Split titled examples into selectable snippets or keep the entire source as one example. */
function extractExamples(source: string): AdocViewerExample[] {
	const lines = source.split("\n");
	const examples: AdocViewerExample[] = [];
	let index = 0;

	while (index < lines.length - 1) {
		const title = lines[index]?.match(/^\.([^.\s].*)$/)?.[1]?.trim();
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

/** Check whether a delimiter begins an example nested inside the current one. */
function isNestedExampleOpening(
	lines: readonly string[],
	delimiterIndex: number,
): boolean {
	let previousIndex = delimiterIndex - 1;
	while (previousIndex >= 0 && lines[previousIndex]?.trim() === "")
		previousIndex -= 1;
	const previousLine = lines[previousIndex]?.trim() ?? "";
	return /^\[[^\]]+\]$/.test(previousLine) || /^\.[^.\s].*/.test(previousLine);
}

/** Build the example picker from the available snippet titles. */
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

/** Run scripts in document order when permitted, sharing external script loads across viewers. */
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

/** Wait for an external script to load or report an error. */
function waitForScript(script: HTMLScriptElement): Promise<void> {
	return new Promise((resolve) => {
		script.addEventListener("load", () => resolve(), { once: true });
		script.addEventListener("error", () => resolve(), { once: true });
	});
}

/** Refresh syntax highlighting and mathematical notation when the host provides the corresponding libraries. */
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

/** Isolate inline script declarations so repeated runs can reuse the same names. */
function scopeScriptContent(script: HTMLScriptElement): string {
	const content = script.textContent ?? "";
	const type = script.type.trim().toLowerCase();
	const isClassicScript =
		!script.src && (type === "" || type === "text/javascript");

	return isClassicScript ? `\n{\n${content}\n}\n` : content;
}

/** Apply the dark syntax theme to a preformatted block. */
function darkCodeBlock(pre: HTMLElement): void {
	pre.classList.add("tp-dark");
	pre.dataset.tpHighlightTheme = "dark";
}

/** Highlight code listings inside the rendered preview. */
async function highlightListings(output: HTMLElement): Promise<void> {
	for (const code of output.querySelectorAll<HTMLElement>("pre > code")) {
		const pre = code.parentElement;
		if (!pre || pre.classList.contains("tp-light")) continue;
		darkCodeBlock(pre);
		// Preserve callouts and any highlighting supplied by the author.
		if (
			code.children.length ||
			code.matches(".nohighlight, [data-highlighted]")
		)
			continue;
		const language =
			code.dataset.lang ?? code.className.match(/\blanguage-([\w-]+)/)?.[1];
		if (!language || !/^[\w+-]+$/.test(language)) continue;
		const highlighter = hljs.getLanguage(language)
			? hljs
			: (await import("highlight.js/lib/common")).default;
		if (highlighter.getLanguage(language)) {
			code.classList.add(`language-${language}`);
			highlighter.highlightElement(code);
		}
	}
}

/** Build a highlighted source block for AsciiDoc or HTML. */
function createCodeBlock(source: string, language: string): HTMLElement {
	const pre = document.createElement("pre");
	darkCodeBlock(pre);
	const code = document.createElement("code");
	code.className = `language-${language}`;
	code.textContent = source;
	hljs.highlightElement(code);
	pre.append(code);
	return pre;
}

/** Normalize pane visibility, showing both panes for an unknown layout. */
function readLayout(value: string): "both" | "source" | "output" {
	return value === "source" || value === "output" ? value : "both";
}

/** Install the viewer stylesheet once per document. */
function ensureStyles(root: ParentNode): void {
	const documentNode = root instanceof Document ? root : root.ownerDocument;
	if (!documentNode || documentNode.getElementById(STYLE_ID)) return;

	const style = documentNode.createElement("style");
	style.id = STYLE_ID;
	style.textContent = CSS;
	documentNode.head.append(style);
}
