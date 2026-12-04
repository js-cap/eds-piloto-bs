# Blocks

Each block lives in `blocks/<name>/` with `<name>.js`, `<name>.css` and, when authors add it in the Universal Editor, `_<name>.json` (definition, model, filter). The **markup contract** is the HTML the block receives from Edge Delivery (rows and cells, in model field order); it must stay stable, since existing pages depend on it. Read the block's header comment before changing it.

BSDS components are created with `createBsds` and registered with `loadBsds` (see [architecture.md](architecture.md)). Adaptation levels are explained in [bsds-adaptation.md](bsds-adaptation.md).

## Page blocks

| Block | Authoring (UE fields) | Markup contract | Renders | Notes |
|---|---|---|---|---|
| `hero` | images desktop/tablet/mobile, alt, eyebrow, text (rich text), link, link text, link type | rows: desktop image, tablet image, mobile image, content (a paragraph before the heading = eyebrow; last paragraph with a lone link = button, bold = solid, italic = outline) | `bsds-banner` with `imageSrcDesktop/Tablet/Mobile` and a fixed `bsds-grid` in its slot | Only the hero of the **first section** preloads its image (LCP). A secondary hero further down has no top margin and shows its `h2` at the `h1` scale (one `h1` per page) |
| `cards` | variant (`classes`): default, `produto`, `mosaico`, `logotipo`; boolean `classes_linha` ("Em linha"); items: image, alt, icon name, text, link, link text, link type | one row per card; cells: image, icon, text (bold first paragraph = title), link | `bsds-card` (+ `bsds-icon`, `bsds-button` or `bsds-link`) or `bsds-image-card` (mosaico) | Mosaic of five cards = irregular grid unless `linha`. Narrow screens: horizontal scroll row (except mosaic). Gradient via `::part(card)` (level 2) |
| `quick-access` | items: link, link text, optional icon name | one row per item: link cell, icon cell | `bsds-quick-access` + `bsds-quick-access-item` | On mobile the component turns into an accordion ("Acesso Rápido") |
| `columns` | variant: "Texto e imagem" (default) or `icones`; columns/rows | rows of cells (`row1/col1…` in AEM) | own layout on tokens (level 5) | `icones`: a paragraph holding only an icon name (`icon-…`) becomes `bsds-icon`. Text links to Google Play / App Store become store badges (`icons/badge-*.png`), since images take no links in UE |
| `product-selector` | title (rich text), label, placeholder, submit label (`submitLabel`); items: product name + simulation link | rows: title, label, placeholder, button label, then one row per product link | box with `bsds-select` (options' value = URL) and `bsds-button` | Navigation only; button disabled until a product is chosen. From 900 px the box (max 780 px) overlaps the hero |
| `news-list` | source folder (`aem-content`), count | rows: folder (link or path), count | `bsds-card` per news item: image, categories, date, title, summary, `bsds-link` | Reads `<folder>/query-index.json` (fallback `/query-index.json`); sorts by `date` (news date), then `published`, then `lastModified`; skips `noindex`. See [authoring-model.md](authoring-model.md#news-index) |
| `breadcrumb` | none (page metadata `breadcrumb=true`) | built from the path | `bsds-breadcrumbs` + `bsds-breadcrumb` | Loaded by the header, below the fixed bar; ancestor titles from `/query-index.json` |
| `fragment` | path | link to a page | the fragment's sections | Boilerplate; `loadFragment` is also used by header and footer |

## Header and footer

| Block | Source | Renders | Doc |
|---|---|---|---|
| `header` | `/nav` fragment (or the page metadata `nav`) | `bsds-page-header`, megamenu panel, top utilities bar, breadcrumb | [header.md](header.md) |
| `header-brand`, `header-menu-group`, `header-tools`, `header-utility-links` | authored only on `/nav` | a stable markup read by `header` and a preview for authors on `/nav` | [header.md](header.md) |
| `footer` | `/footer` fragment, rich text: institutional groups (heading + text), link groups (heading + list), bottom bar (copyright + links) | own columns on tokens (accordion below 900 px), `bsds-footer-basic` bottom bar (legal links in `content`, social networks as icons), back-to-top link with `bsds-icon` | — |

The footer still reads rich text by section position; moving it to blocks with fields, as done for `/nav`, is a candidate next step.

## Adding a block

1. Agree the markup contract first (rows, cells, variants); it is the contract with authors.
2. Create `_<name>.json` with the definition, model and filter; add the block to the section filter in `models/_section.json` if authors place it in regular sections; run `npm run build:json` (see [authoring-model.md](authoring-model.md)).
3. Write `<name>.js`: read rows defensively (authors may leave fields empty; empty fields still produce rows), use `moveInstrumentation` (`scripts/scripts.js`) when replacing an item row so the Universal Editor can still select it, build BSDS components with `createBsds`, `await loadBsds()`.
4. Reserve the component's height in CSS before it renders (a `min-height`, or rules on `bsds-*:not(:defined)`), to avoid layout shift.
5. Mark each adaptation with `BSDS adaptation (level N)`.
6. Test it on a draft page (see [testing.md](testing.md)) and add it to this table.
