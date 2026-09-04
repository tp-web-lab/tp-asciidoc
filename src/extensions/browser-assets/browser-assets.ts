import { type Document, Postprocessor, type Registry } from "@asciidoctor/core";

const HIGHLIGHT_ASSETS = `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/default.min.css" data-tp-asciidoc-asset="highlight.js">
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js" data-tp-asciidoc-asset="highlight.js" onload="globalThis.hljs?.highlightAll()"></script>`;

const MATHJAX_ASSETS = `<script type="text/x-mathjax-config" data-tp-asciidoc-asset="mathjax">
MathJax.Hub.Config({
  messageStyle: "none",
  tex2jax: {
    inlineMath: [["\\\\(", "\\\\)"]],
    displayMath: [["\\\\[", "\\\\]"]],
    ignoreClass: "nostem|nolatexmath"
  },
  asciimath2jax: {
    delimiters: [["\\\\$", "\\\\$"]],
    ignoreClass: "nostem|noasciimath"
  },
  TeX: { equationNumbers: { autoNumber: "none" } }
})
MathJax.Hub.Register.StartupHook("AsciiMath Jax Ready", function () {
  MathJax.InputJax.AsciiMath.postfilterHooks.Add(function (data, node) {
    if ((node = data.script.parentNode) && (node = node.parentNode) && node.classList.contains("stemblock")) {
      data.math.root.display = "block"
    }
    return data
  })
})
</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/2.7.9/MathJax.js?config=TeX-MML-AM_SVG" data-tp-asciidoc-asset="mathjax"></script>`;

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
