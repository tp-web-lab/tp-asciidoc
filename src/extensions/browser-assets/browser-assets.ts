import { type Document, Postprocessor, type Registry } from "@asciidoctor/core";
import { reportToolLoaded, toolLoadedScript } from "@tp/tp-utilities";

const HIGHLIGHT_ASSETS = `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/default.min.css" data-tp-asciidoc-asset="highlight.js">
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js" data-tp-asciidoc-asset="highlight.js" onload="${toolLoadedScript("highlightjs", "Highlight.js", "globalThis.hljs?.versionString").replaceAll('"', "&quot;")} globalThis.hljs?.highlightAll()"></script>`;

const MATHJAX_READY =
	`(${reportToolLoaded.toString()})("mathjax", "MathJax", globalThis.MathJax.version || "4", "SVG");`.replaceAll(
		'"',
		"&quot;",
	);

const MATHJAX_ASSETS = `<script data-tp-asciidoc-asset="mathjax">
if (!globalThis.MathJax?.startup?.promise) globalThis.MathJax = {
  loader: { load: ["input/tex", "input/asciimath", "output/svg"] },
  tex: {
    inlineMath: [["\\\\(", "\\\\)"]],
    displayMath: [["\\\\[", "\\\\]"]],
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
globalThis.MathJax.startup?.promise?.then(() => { ${MATHJAX_READY.replaceAll("&quot;", '"')} });
</script>
<script id="tp-mathjax-script" src="https://cdn.jsdelivr.net/npm/mathjax@4/tex-svg.js" data-tp-asciidoc-asset="mathjax" onload="MathJax.startup.promise.then(() => { ${MATHJAX_READY} })"></script>`;

/** Adds browser integrations required by source and STEM syntax. */
export class BrowserAssetsPostprocessor extends Postprocessor {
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

function outputUsesSourceBlocks(output: string): boolean {
	return /<pre\b[^>]*\bclass=["'][^"']*\bhighlight\b/i.test(output);
}

function outputUsesStem(output: string): boolean {
	return (
		/\bclass=["'][^"']*\bstemblock\b/i.test(output) ||
		/\\\([^\n]*\\\)|\\\$[^\n]*\\\$/m.test(output)
	);
}

/** Register automatic Highlight.js and MathJax asset injection. */
export function registerBrowserAssets(registry: Registry): void {
	registry.postprocessor(BrowserAssetsPostprocessor);
}

function usesSourceBlocks(source: string): boolean {
	return /^\[source(?:[,.%#][^\]]*)?\]\s*$/m.test(source);
}

function usesStem(source: string): boolean {
	return (
		/^\[(?:stem|latexmath|asciimath)(?:[,.%#][^\]]*)?\]\s*$/m.test(source) ||
		/(?:^|[^\\\w-])(?:stem|latexmath|asciimath):\[[^\]]*\]/m.test(source)
	);
}
