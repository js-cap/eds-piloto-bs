# Authoring model (Universal Editor)

How blocks and sections are modeled for authors, and the lessons learned. Reference: [Content modeling for AEM authoring projects](https://www.aem.live/developer/component-model-definitions).

## Files and build

- Each block declares its definitions, models and filters in `blocks/<name>/_<name>.json`; default content, page metadata and sections are in `models/_*.json` (`_section.json`, `_page.json`, `_header-menu.json`…).
- `npm run build:json` merges them into `component-definition.json`, `component-models.json` and `component-filters.json` (the pre-commit hook also runs it). Commit the generated files.
- `npm run lint` validates the models with the xwalk rules ([eslint-plugin-xwalk](https://github.com/adobe-rnd/eslint-plugin-xwalk)).
- The Universal Editor and the content conversion read these files from `main`: a new model must be on `main` before authors (or a migration) can use it.
- Authoring labels are in Portuguese ("Variante", "Rótulo", "Ícone"…); field names in English.

## Rules learned

### Field collapse and orphan fields

Fields ending in `Title`, `Type`, `MimeType`, `Alt` or `Text` are attributes of the field with the base name (`link` + `linkText` + `linkType` → one `<a>`; `image` + `imageAlt` → one `<img>`). A field like `buttonText` with no `button` field is an **orphan** and fails the lint: rename it (`product-selector` uses `submitLabel`).

When a value is needed even without its base field, do not collapse it: `header-menu-group` uses `title` + `link` (two cells) instead of `linkText` + `link`, so a group can have a title without a link.

### Block options

The variant is a `select` named `classes`; extra options are grouped fields named `classes_<option>` (element grouping), which add a class. `cards` uses `classes` (`produto`, `mosaico`, `logotipo`) plus the boolean `classes_linha`. A `classes` value with a space becomes one hyphenated class, so options must be separate fields.

### Empty fields keep their rows

Every model field renders a row (or cell) even when empty, in model order. Blocks read rows by position for block fields and treat the remaining rows as items (`header-menu-group`, `product-selector`).

### Section types

A section can have its own definition, model and filter (resource type of the core section), like `header-menu` ("Menu do cabeçalho"). Its field values are rendered as **attributes on the section element** (`data-label`, `data-placement`), not as a section-metadata block. The filter restricts what authors can add inside (only `header-menu-group`). Add the section type to the `main` filter (`models/_component-filters.json`).

### Columns

The core `columns` component has rows and cells identified by `id` (`row1`, `col1`, `col2`), with default content inside the cells. The `columns` block reads them as rows and cells.

### Selects instead of names to remember

Icons are chosen in curated `select` fields with Portuguese labels (`header-menu-group`, `header-tools`) instead of typing BSDS icon names. Adding an icon means adding an option to the model. Older blocks (`cards`, `quick-access`) still take the icon name as text.

### Links and images

- `aem-content` fields give a page picker and accept external URLs.
- Images authored in the Universal Editor take no link. Where a linked image is needed (app store badges in `columns`), authors write a text link and the block renders the image.

### Icons in text

`:name:` in rich text becomes a `span.icon`; `decorateBsdsIcons` (`scripts/scripts.js`) renders it as `bsds-icon`, except the local files in `LOCAL_ICONS`. Prefer select fields in new blocks.

## Page metadata

`models/_page.json` adds to the defaults: `breadcrumb` (show the trail), `publication-date` (news date, a `date-time` with `valueType: date`) and `category` (news categories, multi text). Page properties render as `<meta>` tags.

## News index

`helix-query.yaml` defines:

- `pages` → `/query-index.json`: `title`, `robots`, `lastModified` (used by the breadcrumb).
- `news` → `/noticias/query-index.json` for `/noticias/**`: adds `description`, `image`, `category`, `date` (`publication-date`), `published` (`published-time`).

Behaviour to remember ([Indexing](https://www.aem.live/developer/indexing)):

- Only **published** pages are indexed (preview is a separate, opt-in partition).
- A page is indexed when published. After changing the index configuration, pages published before the change need a reindex (Index Admin tool); new pages do not.
- JSON responses return 1000 rows without `limit`.

## The `/nav` model

See [header.md](header.md#authoring-the-nav-page).
