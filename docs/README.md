# Implementation docs

How this pilot is built: the Bradesco Seguros institutional portal (home and Seguro Patrimonial pages) on Edge Delivery Services with AEM authoring (Universal Editor), rendering the components of the BS Design System library (BSDS Lib Component).

This folder documents the implementation: how the site loads and adapts the Design System components, the contracts between blocks and authored content, the authoring model, how changes are verified, and the lessons learned along the way.

Markdown files are not served by the site: `.hlxignore` ignores `*.md`.

## Index

| Doc | Read it before you… |
|---|---|
| [architecture.md](architecture.md) | change page loading, global styles, `scripts/scripts.js` or the BSDS loader (`scripts/bsds.js`) |
| [bsds-adaptation.md](bsds-adaptation.md) | adapt a BSDS component, or update the library version |
| [blocks.md](blocks.md) | change or add a block |
| [header.md](header.md) | change the header, the `/nav` page or any `header-*` block |
| [authoring-model.md](authoring-model.md) | change a component model, a filter, a section type or the query index |
| [testing.md](testing.md) | test a change locally or check it after publishing |
| [shadow-dom-pitfalls.md](shadow-dom-pitfalls.md) | handle events, focus or styles of a BSDS web component |

## Keeping the docs current

- A change that alters what a doc says updates that doc **in the same commit**: a block's fields or markup contract, a BSDS adaptation, a new pitfall, a testing step.
- Names in the docs (functions, classes, selectors, files) must match the code: search for them before committing.
