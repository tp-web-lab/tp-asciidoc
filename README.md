# @tp/tp-asciidoc

Asynchronous AsciiDoc parser and semantic HTML renderer for the browser, built
on `@asciidoctor/core` v4.

```ts
import { TpAsciidocParser } from '@tp/tp-asciidoc';

const asciidoc = new TpAsciidocParser();
const html = await asciidoc.render('Hello, *Asciidoctor*');
// <p>Hello, <strong>Asciidoctor</strong></p>
```

The exported `SemanticHtml5Converter` extends Asciidoctor's HTML5 converter.
It preserves AsciiDoc features and attributes while removing presentational
`div` wrappers or replacing them with semantic elements.

