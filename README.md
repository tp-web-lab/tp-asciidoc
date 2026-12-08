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

### Shared presentation

Source blocks load the Highlight.js runtime without imposing a theme stylesheet. Their default typography, padding, borders and syntax colors come from the host stylesheet (`tp-base` in TP components). Explicit author dimensions and alignments are preserved.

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

## Native syntax adaptations

These built-in TP extensions preserve semantic HTML and explicit author properties during conversion. They are not claims of support by unmodified upstream parsers. Default presentation belongs to the shared TP stylesheet.

| Feature | TP options and behavior |
| --- | --- |
| Native table dimensions | `column-widths`, `table-width`, `table-layout`; absolute lengths, percentages, `auto`, `*` and weighted shares such as `2*`. One width per logical column. |
| Cell borders | `cell-borders="1,1/border-bottom=2px solid #356a87"`; one-based cell origins, including headers and merged cells. Sides, widths, supported colors and line styles are retained. |
| List markers and spacing | `list-label`, `list-start`, `list-resume`, `list-itemsep`, `list-topsep`, `list-leftmargin`; counter templates `@1`, `@a`, `@A`, `@i`, `@I`, and `@@` for a literal at sign. |
| Individual list markers | `list-item-labels="1=Special; 3=!"`; one-based positions, percent-encoded separators. Markers contain plain text. |
| Image transformations | `image-angle`, `image-scale`, `image-trim` (left, bottom, right, top), `image-clip`, `image-fit=contain`, `image-origin="left top"` or `"25% 75%"`. |
| Semantic media | Controls, autoplay, loop, muted, preload, poster, accessible label, dimensions and ID. `sources` is a JSON array of src/type/media; `tracks` is a JSON array of src/kind/srclang/label/default. |

Use named attributes before native tables and lists; put image options inside native image macros. AsciiDoc table specifiers retain spans and horizontal/vertical alignment.

Media use `video::clip.mp4[tp-media=true,controls=true]` and `audio::sound.mp3[...]`. `tp-media=true` selects exact semantic media options. Use `tp-media-sources` as the target when only child sources are present; quote the JSON arrays with single quotes.

Native source blocks accept `linenums`, `start=20`, `role="tp-dark"` or `role="tp-light"`. `literal-tail="%20%0A"` on source or literal blocks preserves terminal whitespace; `-` means an empty tail. Ordinary source and literal blocks do not need this conversion option. Untitled quotations without attribution render directly as blockquote; their roles are applied once to that element.

The complete guide and editable examples are maintained in [`@tp/tp-docs`, asciidoc](https://github.com/tp-web-lab/tp-docs/tree/main/packages/asciidoc/public/docs). Tables, list markers, image transformations, media, and literal code each have dedicated examples.

Limits: rich list markers, complex figures, arbitrary CSS transformations and unsupported author attributes may still require an explicit representation. The converter’s native-syntax audit distinguishes these limits from the supported cases.

### Native paragraph attributes

A block attribute list can attach HTML attributes directly to a paragraph:

```asciidoc
[#part.note%hidden,data-kind=""]
Text
```

`#part` supplies the ID, `.note` the class, `%hidden` a boolean attribute and `data-kind=""` an explicitly empty value. TP preserves these attributes on the semantic `<p>` element without requiring a `[p]` directive. Asciidoctor processing attributes such as `subs` are not emitted as HTML attributes.

## Native language scopes and attributes

Native section headings, paragraphs and quote blocks retain named and boolean attributes. Use `[lang="fr"]` before a paragraph, `[quote,lang="en",cite="https://example.org"]` before a quote block, and `[lang="en"]#text#` for an attributed inline span. Class-only spans retain `[.note]#text#`. Attributed level-one headings can use `[discrete,...]` and `= Title`. Additional HTML attributes on these native constructs are TP adaptations, not portable upstream behavior.

```asciidoc
[role="note",lang="en",data-kind="example"]
[[Part_A]]
== A multilingual heading

[lang="fr"]
Bonjour [lang="en"]#world#.

[quote,lang="en",cite="https://example.org"]
____
A quotation with *emphasis*.
____

link:#Part_A[Back to the heading]
```


## Compound native structures

The TP figure-layout option groups native content into a semantic figure. Its value starts with caption-index:count:inline or caption-index:count:blocks. The index is zero-based among the figure children, including the leading content blocks; count is the number of caption blocks. Optional figure.NAME=VALUE and caption.NAME=VALUE entries follow, separated by semicolons. Attribute values are percent-encoded. Content stays in native image, paragraph and list syntax; the option contains no HTML. The image-led form remains available; general figures and mixed captions use the native container forms described below.

Rich per-item markers use list-item-markup instead of list-item-labels. Each value contains inline markup in the current language, percent-encoded when needed to protect attribute syntax (for example, Markdown bold uses 1=%2A%2AA%2A%2A). The marker is rendered by the same parser as the list. Plain labels remain literal. Positions are one-based, and nested lists have independent labels.

Use a native compound example block: `[example,figure-layout="1:2:blocks"]` followed by `====`, the primary image and body, then `====`. This TP option changes the semantic container to a figure.


## General figures, multiline attributes and media replacement content

Nested and empty figures are supported, including an empty caption at its original position. In figure-layout, caption-present=true distinguishes an empty caption from no caption. Nested compound blocks retain independent caption ranges. In LaTeX, nested figure environments preserve the HTML structure; they do not implement TeX float placement.

The sources and tracks JSON options accept valid HTML attribute names with string values; track default is boolean. Attribute line breaks are preserved. The children-order option lists each source (s0, s1), track (t0, t1) and replacement-content group (b0, b1) in its original order. Indices are zero-based within each group. Every child must occur exactly once; missing, duplicate and out-of-range references are rejected when the complete body is rendered. The optional fallback-unwrap list identifies native paragraphs whose inline content belongs directly inside the media element. These options contain grouping metadata, not HTML content. The parser consumes all grouping metadata.

General figures can start with a code block, a list or another native block instead of an image. Mixed captions retain both phrasing content and paragraphs. The figure-layout option keeps the caption range; unwrap=N,M identifies temporary paragraph positions whose phrasing content must remain directly inside the figure or caption. These are TP options on native structures, not raw HTML payloads. Default presentation remains the responsibility of the host styles.

The tp-attributes option carries a percent-encoded JSON object when an attribute contains line breaks or tabs. This preserves LF, CRLF, blank lines and tabs exactly; the option is consumed by the parser and does not remain in the HTML pivot. Ordinary single-line attributes keep their usual native notation. The same envelope preserves additional attributes on native audio/video elements. It contains attribute values only, never document content.

Native headings retain their levels and attributes inside quotations and list items. AsciiDoc uses discrete titles in these contexts. RST explicitly marked heading contexts have independent title-adornment scopes; heading-levels preserves the document-wide sequence. Duplicate exact anchors and ambiguous references remain errors.

Native audio/video can retain rich replacement content: text, links, emphasis, paragraphs and lists. The replacement body is parsed in the source language. It is not automatically used as the accessible label or poster. Source and track children keep their existing validated options.

A native compound example block with `[example,figure-layout="..."]` also accepts figures without images. For media, `[example,media-container="inline"]` or `blocks` groups a native media macro and its replacement body; the example wrapper is consumed.

## Compound image transformations and attributes

Compound 2D image transformations use `image-transform="translate(12px, -4px) rotate(20deg) scale(0.8, 1.2) skewX(10deg)"`. The order is preserved; `matrix`, translate/scale/skew (including X/Y forms) and rotate are supported. Do not combine this option with image-scale or image-angle. The `image-attributes` option carries a URI-encoded JSON object of explicit image attributes, including title, id, class, loading, decoding, fetchpriority, srcset, sizes, ARIA and data attributes. This metadata contains attributes only. These TP options decorate native images, including inline images and images inside tables; they are not standard upstream syntax. Ordered 2D and 3D transforms are supported, including matrix3d, perspective, rotateX/Y/Z, rotate3d, translate3d and scale3d. Arguments may use balanced calc(), min(), max(), clamp() and var() expressions. Expressions are preserved, not evaluated; custom properties must exist in the destination page or provide a fallback. This is a restricted transform grammar, not arbitrary CSS: other style properties and important declarations still require an explicit representation.

## Deeply nested attributed spans

Attributed spans can use a longer matching hash delimiter to avoid collisions when nested: `[lang="en"]###outer [lang="de"]##middle [lang="es"]#inner# middle## outer###`. One and two hashes are native AsciiDoc forms; three or more extend the TP parser. Three levels are covered by the conversion tests. Literal code and escaped delimiters retain their literal content.

### Empty attributed inline spans

The TP `tp-empty=true` option on an inline span/role consumes its required source placeholder without rendering text or retaining the option as an HTML attribute. Other attributes remain on the empty span. This preserves invisible occurrence markers during markup conversions. It is a TP extension, not standard syntax of the underlying parser.

## Automatic numbering and conversion

Automatic numbering retains document-local decimal section, figure, table and code counters during conversion. New headings and captioned objects are numbered from the retained counters. Convert back to Markdown to recover editable counter settings. Object series restart at each h1 by default. Set `within` to a heading level (1–6) or to `false` for one sequence per page.

See the Automatic numbering section in the language documentation for native declarations and TP options. The semantic HTML includes a non-visible `template[data-tp-numbering]` and identifiable generated labels. Conversion retains the rules; HTML exports include a standalone runtime. Labels typed as ordinary text are never inferred to be automatic.

Supported declaration example:

```asciidoc
:sectnums:
:sectnumlevels: 3
:sectnum-start: 2.3
:figure-numbering:
:figure-start: 7
:figure-prefix: "2."
:figure-caption: Figure

== Results

=== Detail
```

Exercise and example counters are also supported. Their semantic targets use `data-numbering="exercise"` or `data-numbering="example"`. Defaults are labels `Exercise` and `Example`, start `1` and no prefix. They are independent, opt-in counters. Conversions retain their rules and stable IDs; interactive questions retain component syntax.

### Author-defined numbering series

To number every musical score in document order, declare a series once:

```asciidoc
:tp-numbering: {"score":{"label":"Partition","selector":"tp-abc-music"}}
```

Each series has its own counter. Use a CSS selector to match objects automatically or mark individual objects with `data-numbering="score"`. See the [shared numbering rules](https://github.com/tp-web-lab/tp-utilities#automatic-document-numbering) for captions, exclusions and built-in series.
