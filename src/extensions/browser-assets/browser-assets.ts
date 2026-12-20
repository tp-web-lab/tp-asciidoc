import { type Document, Postprocessor, type Registry } from "@asciidoctor/core";
import { toolLoadedScript } from "@tp/tp-utilities";
import { MATHJAX_URL } from "@tp/tp-utilities/mathjax";

const HIGHLIGHT_ASSETS = `<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js" data-tp-asciidoc-asset="highlight.js"></script>
<script data-tp-asciidoc-asset="highlight.js">
(() => {
  const ready = () => {
    ${toolLoadedScript("highlightjs", "Highlight.js", "globalThis.hljs?.versionString")}
    globalThis.hljs?.highlightAll();
  };
  if (globalThis.hljs) ready();
  else document.currentScript.previousElementSibling.addEventListener("load", ready, { once: true });
})();
</script>`;

const MATHJAX_READY = toolLoadedScript(
	"mathjax",
	"MathJax",
	'globalThis.MathJax.version || "4"',
	'"SVG"',
);

// AsciiDoc wraps AsciiMath in \$; TeX escape processing would consume those markers.
const MATHJAX_ASSETS = `<script data-tp-asciidoc-asset="mathjax">
if (!globalThis.MathJax?.startup?.promise) globalThis.MathJax = {
  loader: { load: ["input/tex", "input/asciimath", "output/svg"] },
  tex: {
    inlineMath: [["\\\\(", "\\\\)"]],
    displayMath: [["\\\\[", "\\\\]"]],
    processEscapes: false,
    tags: "none"
  },
  asciimath: {
    delimiters: [["\\\\$", "\\\\$"], ["\u0060", "\u0060"]]
  },
  svg: {
    fontCache: "local",
    postFilters: [({math, data}) => {
      if (math.start?.node?.parentElement?.closest('.stemblock, [data-mathjax-display="true"]')) {
        math.display = true;
        data.setAttribute("display", "true");
      }
    }]
  },
  options: { ignoreHtmlClass: "nostem|nolatexmath|noasciimath", enableSpeech: false }
};
globalThis.MathJax.startup?.promise?.then(() => { ${MATHJAX_READY} });
</script>
<script id="tp-mathjax-script" src="${MATHJAX_URL}" data-tp-asciidoc-asset="mathjax"></script>
<script data-tp-asciidoc-asset="mathjax">
(() => {
  const ready = () => globalThis.MathJax.startup.promise.then(() => { ${MATHJAX_READY} });
  if (globalThis.MathJax?.startup?.promise) ready();
  else document.currentScript.previousElementSibling.addEventListener("load", ready, { once: true });
})();
</script>`;

/** Adds browser integrations required by source and STEM syntax. */
export class BrowserAssetsPostprocessor extends Postprocessor {
	/**
	 * Add missing highlighting and math assets when the document needs them.
	 * @param document Parsed document used to detect source and math blocks.
	 * @param output HTML generated before browser assets are added.
	 * @returns HTML with missing assets appended, or the unchanged output if none are needed.
	 */
	override process(document: Document, output: string): string {
		const source = document.getSource() ?? "";
		const assets: string[] = [];

		if (
			(usesSourceBlocks(source) || outputUsesSourceBlocks(output)) &&
			!output.includes('data-tp-asciidoc-asset="highlight.js"')
		) {
			assets.push(HIGHLIGHT_ASSETS);
		}

		if (
			(usesStem(source) || outputUsesStem(output)) &&
			!output.includes('data-tp-asciidoc-asset="mathjax"')
		) {
			assets.push(MATHJAX_ASSETS);
		}

		return assets.length > 0 ? `${output}\n${assets.join("\n")}` : output;
	}
}

/** Detect code listings in the converted HTML. */
function outputUsesSourceBlocks(output: string): boolean {
	return /<pre\b[^>]*\bclass=["'][^"']*\bhighlight\b/i.test(output);
}

/** Detect math markup in the converted HTML. */
function outputUsesStem(output: string): boolean {
	return (
		/\bclass=["'][^"']*\bstemblock\b/i.test(output) ||
		/\\\([^\n]*\\\)|\\\$[^\n]*\\\$/m.test(output)
	);
}

/**
 * Register automatic Highlight.js and MathJax asset injection.
 * @param registry Asciidoctor extension registry that will receive the asset postprocessor.
 * @returns No value. Registration modifies the supplied registry.
 */
export function registerBrowserAssets(registry: Registry): void {
	registry.postprocessor(BrowserAssetsPostprocessor);
}

/** Detect source block headers in the original AsciiDoc text. */
function usesSourceBlocks(source: string): boolean {
	return /^\[source(?:[,.%#][^\]]*)?\]\s*$/m.test(source);
}

/** Check the document for mathematical content. */
function usesStem(source: string): boolean {
	return (
		/^\[(?:stem|latexmath|asciimath)(?:[,.%#][^\]]*)?\]\s*$/m.test(source) ||
		/(?:^|[^\\\w-])(?:stem|latexmath|asciimath):\[[^\]]*\]/m.test(source)
	);
}
