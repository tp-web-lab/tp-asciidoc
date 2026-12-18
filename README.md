# @tp/tp-asciidoc

Convert AsciiDoc to semantic HTML in the browser or inspect its document tree.

Documentation : [https://tp-web-lab.github.io/tp-docs/asciidoc/](https://tp-web-lab.github.io/tp-docs/asciidoc/)

Built on [Asciidoctor.js](https://github.com/asciidoctor/asciidoctor.js),
`tp-asciidoc` supports standard HTML custom elements and lets you choose your own CSS.

`tp-asciidoc` is published under the [European Union Public Licence (EUPL) 1.2](./LICENSE).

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
