# @tp/tp-asciidoc

**tp-asciidoc** is part of the <a href="https://tp-web-lab.github.io/tp-docs/" target="_blank" rel="noopener noreferrer"><img src="https://tp-web-lab.github.io/tp-docs/logo-tp.svg" alt="TP" width="24" height="24" align="middle"> web ecosystem</a>, a collection of web tools designed for creating **interactive technical documents for educational purposes**.

**tp-asciidoc** is an adaptation of [Asciidoctor.js](https://github.com/asciidoctor/asciidoctor.js)
designed specifically for the browser. Its only output format is
[**semantic HTML**](https://developer.mozilla.org/en-US/curriculum/core/semantic-html/).

**tp-asciidoc** is CSS-agnostic.
The generated HTML requires no particular stylesheet. You can keep the browser’s
default styles, write your own CSS or use a stylesheet such as
[Water.css](https://watercss.kognise.dev/), [Simple.css](https://simplecss.org/)
or [matcha.css](https://matcha.mizu.sh/). They style standard HTML elements
without requiring you to add classes.

**tp-asciidoc** supports [**standard HTML custom elements**](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements).
You can mix AsciiDoc with standard HTML custom elements. These elements can render
their content in the light DOM or a shadow DOM. To use a component that exists
only in a framework’s virtual DOM, first expose it as a custom element.

**tp-asciidoc** is published under the [European Union Public Licence (EUPL) 1.2](./LICENSE).

**Documentation** : [https://tp-web-lab.github.io/tp-docs/asciidoc/](https://tp-web-lab.github.io/tp-docs/asciidoc/)

## Quick start

Import the package in a JavaScript module and pass the same source to
`parse()` and `convert()` to compare their results.

```js
import { parse, convert } from "@tp/tp-asciidoc";

const source = `= Greetings

Hello, *AsciiDoc*!`;

const doc = await parse(source);
console.log(doc.getTitle()); // Greetings

const html = await convert(source);
console.log(html); // <p>Hello, <strong>AsciiDoc</strong>!</p>
```

## Choosing a function

| Input | Document tree | HTML |
| --- | --- | --- |
| AsciiDoc text | `parse(source)` | `convert(source)` |
| File URL | `loadAndParse(url)` | `loadAndConvert(url)` |

All four functions return a promise and accept an optional second argument.
For example, `convert(source, { standalone: true })` produces a complete HTML
document. By default, `convert()` returns a fragment.

## Interactive viewer

Importing the package registers `<tp-adocviewer>`. It displays AsciiDoc beside
the rendered result and lets readers switch to the generated HTML code.

```html
<tp-adocviewer value="Hello, *AsciiDoc*!"></tp-adocviewer>
```

Use an `[adocviewer]` block to embed the same viewer in an AsciiDoc document.
Both forms work without `@tp/tp-components`.
