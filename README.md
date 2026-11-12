# @tp/tp-asciidoc

Asynchronous AsciiDoc parser and semantic HTML renderer for the browser, built
on `@asciidoctor/core` v4.

TeX and AsciiMath formulas use MathJax 4 with SVG output, matching
`@tp/tp-markdown` and `@tp/tp-restructuredtext`. Generated HTML includes the
required browser assets; dynamically inserted content must activate those scripts
and await `MathJax.startup.promise` before calling `MathJax.typesetPromise([root])`.
The built-in viewer and `tp-asciidoc` handle this initialization.

```ts
import { TpAsciidocParser } from '@tp/tp-asciidoc';

const asciidoc = new TpAsciidocParser();
const html = await asciidoc.render('Hello, *Asciidoctor*');
// <p>Hello, <strong>Asciidoctor</strong></p>
```

The exported `SemanticHtml5Converter` extends Asciidoctor's HTML5 converter.
It preserves AsciiDoc features and attributes while removing presentational
`div` wrappers or replacing them with semantic elements.

### Paragraph styles

A CSS `style` attribute immediately before a paragraph is preserved on its HTML
`p` element. It can be combined with an ID and roles. Named AsciiDoc block styles
such as `[normal]` retain their original meaning.

```asciidoc
[style="margin-bottom:1rem;"]
*tp-asciidoc* is an adaptation of https://github.com/asciidoctor/asciidoctor.js[`asciidoctor.js`] to make it easy to use *tp-components*.
```

## Official syntax quick reference compatibility fixture

The complete upstream [AsciiDoc Syntax Quick Reference](https://docs.asciidoctor.org/asciidoc/latest/syntax-quick-reference/) is available in `tests/fixtures/syntax-quick-reference/`, including its original sources, CC BY 4.0 attribution and an expanded `standalone.adoc` for parser experiments. Run `pnpm exec vitest run tests/quick-reference.test.ts`. See the fixture README for its pinned revision, adaptation details and the limits of the conversion test.

Literal and listing blocks without titles render directly as `<pre>` (with `<code>` where applicable). Blocks with titles retain `<figure>` and `<figcaption>`. Untitled blocks preserve their identifiers and custom roles on `<pre>`.

AsciiDoc admonitions render as `tp-callout`: `NOTE` uses `info`, `TIP` uses
`success`, `IMPORTANT` uses `brand`, `WARNING` uses `warning`, and `CAUTION`
uses `danger`. Each callout displays a matching TP icon (`info`,
`lightbulb-outline`, `information`, `warning`, or `dangerous`). Captions, block titles, anchors, roles and rich content are preserved.
Load `tp-callout` from `@tp/tp-components` or use its autoloader to style them.

With `:showtitle:`, embedded documents display their authors, email links and
revision information below the document title. Without a displayed title, the
embedded header metadata remains hidden.

### UI macros enabled by default

`TpAsciidocParser` enables the `experimental` attribute by default for `parse`,
`render` and `convert`, including the exported convenience functions. Documents
can use `kbd:[Ctrl+T]`, `menu:File[Save]` and `btn:[OK]` without an
`:experimental:` header. Other supplied attributes remain intact.

The default is overridable: use `:experimental!:` in the document header or
explicitly unset the attribute in parser options to disable these macros.
