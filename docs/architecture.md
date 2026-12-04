# Architecture

The site follows the [aem-boilerplate-xwalk](https://github.com/adobe-rnd/aem-boilerplate-xwalk) structure: content authored in AEM with the Universal Editor, delivered as HTML by Edge Delivery Services and decorated in the browser by `scripts/` and `blocks/`. This doc covers what the pilot adds on top of the boilerplate.

## Page loading

`scripts/scripts.js` keeps the three phases of the boilerplate ([Keeping it 100](https://www.aem.live/developer/keeping-it-100)):

| Phase | What runs | Pilot additions |
|---|---|---|
| Eager (`loadEager`) | `decorateMain`, first section (LCP) | `lang="pt-BR"`; `breadcrumb-enabled` class on `body` when the page metadata sets `breadcrumb=true`, so the header reserves the breadcrumb height before it loads; BSDS stylesheet early on desktop or when fonts were already loaded in the session |
| Lazy (`loadLazy`) | header, other sections, footer, `lazy-styles.css` | BSDS stylesheet; the BSDS components when default content uses them (`bsds-section-heading`, `bsds-icon`) |
| Delayed (`loadDelayed`) | `delayed.js` after 3 s | nothing yet (martech goes here) |

`decorateMain` adds three decorations to the boilerplate ones:

- `decorateBsdsIcons` — an authored icon `:name:` (a `span.icon`) becomes a `bsds-icon` (`icon-name`), unless the name is a file in `/icons` (`LOCAL_ICONS`: `search`, `logo-bradesco-seguros`). Without it the default `decorateIcons` would request `/icons/<name>.svg`, which does not exist for BSDS icons.
- `decorateButtons` — a link alone in a paragraph becomes a button when authored in bold (`primary`), italic (`secondary`) or both (`accent`); styled as `bsds-button` in `styles/styles.css`.
- `decorateSectionHeadings` — an `h2` in default content is wrapped in `bsds-section-heading` (title with the red bar).

## BSDS library

The BS CDN serves the library's ESM loader without CORS headers, so a site on `*.aem.page`/`*.aem.live` cannot import it from there. The pilot vendors it:

- `tools/bsds/vendor-bsds.mjs <version>` copies the public distribution (loader, lazy chunks, CSS, typography, and the icons listed in `tools/bsds/icons.txt`) into `vendor/bsds/<version>/`.
- The copy lives in the orphan **`vendor` branch** of this repository (`vendor/` is git-ignored on `main`) and is served from `https://vendor--eds-piloto-bs--js-cap.aem.live/vendor/bsds/<version>/`, with `access-control-allow-origin` set by the site's custom headers for `/vendor/**`.
- `scripts/bsds.js` pins `BSDS_VERSION` and exposes:

| Function | Use |
|---|---|
| `loadBsdsStyles()` | loads the library stylesheet once (tokens, Bradesco Sans faces, global rules) |
| `loadBsds()` | loads the styles and registers the web components once; blocks await it before relying on a component |
| `createBsds(tag, props)` | creates a `bsds-*` element with **properties** (not attributes), needed for array/object props such as `links`, `config`, `content` |
| `socialIcon(a)` | BSDS icon for a link to a social network, by domain |

Blocks build their markup with `createBsds`, then `await loadBsds()` and, when layout depends on the rendered component, `await el.componentOnReady?.()` (Stencil) before the block counts as loaded.

`head.html` sets the CSP (`script-src 'nonce-aem' 'strict-dynamic' …`); the library is imported by `scripts/bsds.js`, so it is covered by `strict-dynamic`.

## Global styles

`styles/styles.css` maps site variables to the BSDS tokens with **fallback values**, so the first paint (before the library stylesheet arrives) already uses the right colors, fonts and spacing:

- colors (`--primary-color: var(--bsds-color-primary-surface, #cc092f)`…), spacing (`--space-*` from `--bsds-padding-*`), radii;
- one font family per weight, as the library does (`--bold-font-family` instead of `font-weight`), with metric-adjusted Arial fallbacks (`bradesco-sans-fallback`) to avoid layout shift on font swap;
- type scale of the library's mobile and web tokens (switch at 768 px);
- **reserved heights** for the header (`--nav-height`, `--utilities-height` from 1200 px, `--breadcrumb-height` with `body.breadcrumb-enabled`), so header and breadcrumb load without layout shift;
- `html:root { height: auto }` over the library's `html { height: 100% }`, which kept the Universal Editor canvas at viewport height;
- section style `light` ("Fundo cinza") for gray sections.

## Fragments

`blocks/fragment/fragment.js` (`loadFragment`) fetches `<path>.plain.html`, runs `decorateMain` and **loads the fragment's blocks**. The header (`/nav`) and the footer (`/footer`) are fragments: when the header reads `/nav`, its blocks are already decorated. See [header.md](header.md).
