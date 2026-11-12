# AsciiDoc Syntax Quick Reference fixture

Source: https://docs.asciidoctor.org/asciidoc/latest/syntax-quick-reference/

Upstream: https://github.com/asciidoctor/asciidoc-docs/blob/45b7693d7327c8850e7f486049c125fb61e666db/docs/modules/ROOT/pages/syntax-quick-reference.adoc

Revision: `45b7693d7327c8850e7f486049c125fb61e666db` (2023-02-26), retrieved 2026-11-12.

Copyright Sarah White, Dan Allen and other contributors. Licensed under **CC BY 4.0**; see `upstream/LICENSE` and https://creativecommons.org/licenses/by/4.0/.

`upstream/` preserves the original quick-reference source, its 35 directly included example/partial files, Antora configuration and license. `standalone.adoc` is a TP adaptation which expands those Antora includes and selects their named tags. Tag markers are removed, but illustrative include directives inside sample snippets are preserved. No examples have been rewritten to make them pass.

`scripts/quick-reference-source.ts` supplies the reproducible expansion used by `tests/quick-reference.test.ts`. The test checks the generated standalone source and complete semantic conversion: 29 level-two headings, 15 tables and 112 preformatted blocks, plus formatting and lists. Run `pnpm exec vitest run tests/quick-reference.test.ts` from the package root.

This is a conversion fixture, not a standalone mirror of the documentation site. Antora cross-page identifiers, relative images/audio/video and external media still need their original publication context. Assets are not vendored. The test uses secure mode and does not fetch or execute the sample include directives. It does not establish visual parity with Asciidoctor's built-in stylesheet, nor availability of every media or link.
