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
