# EDS pilot — Bradesco Seguros institutional portal

Pilot of the Bradesco Seguros institutional portal (home and Seguro Patrimonial pages) on Edge Delivery Services with AEM authoring (Universal Editor), based on [aem-boilerplate-xwalk](https://github.com/adobe-rnd/aem-boilerplate-xwalk). Blocks render the components of the BS Design System library (BSDS Lib Component), loaded from the `vendor` branch (`scripts/bsds.js`); where the library has no component, blocks are styled on its tokens.

## Environments

- Preview: https://main--eds-piloto-bs--js-cap.aem.page/
- Live: https://main--eds-piloto-bs--js-cap.aem.live/
- Feature branch preview: `https://<branch>--eds-piloto-bs--js-cap.aem.page/`

## Documentation

Implementation docs are in [`docs/`](docs/README.md):

- [Architecture](docs/architecture.md): page loading, BSDS loader, global styles
- [Adapting BSDS components](docs/bsds-adaptation.md): adaptation levels, code markers, library updates
- [Blocks](docs/blocks.md): catalog, authoring fields and markup contracts
- [Header](docs/header.md): `/nav` authoring model, desktop panel, fixed bar
- [Authoring model](docs/authoring-model.md): Universal Editor modeling lessons, news index
- [Testing and verification](docs/testing.md): local drafts, browser checks, Lighthouse
- [Shadow DOM pitfalls](docs/shadow-dom-pitfalls.md)

Agents also follow [`AGENTS.md`](AGENTS.md). Adobe references: [AEM Authoring](https://www.aem.live/docs/aem-authoring), [Universal Editor Tutorial](https://www.aem.live/developer/ue-tutorial), [Component Model Definitions](https://www.aem.live/developer/component-model-definitions), [Authoring Path Mapping](https://www.aem.live/developer/authoring-path-mapping).

## Prerequisites

- Node.js 20 or newer; **24 recommended** (tested; Stylelint does not start on Node 18)
- AEM Cloud Service release 2026.4 or newer

## Setup and local development

```sh
npm i
npx -y @adobe/aem-cli up --no-open --html-folder drafts
```

The local server (http://localhost:3000) serves the working copy's code with the content previewed by authors. Static test pages go in `drafts/` (git-ignored, never pushed); see [Testing and verification](docs/testing.md).

```sh
npm run lint          # ESLint (with the xwalk model rules) and Stylelint
npm run build:json    # merge the _*.json models after changing them
```

## Project structure

```
blocks/                 one folder per block: <name>.js, <name>.css, _<name>.json (UE model)
  header/               header from the /nav page (bsds-page-header, menu panel, top bar)
  header-*/             blocks authored on /nav (brand, menu groups, tools, top bar links)
models/                 models of default content, page metadata, sections and section types
scripts/aem.js          AEM library (never modified)
scripts/scripts.js      page decoration and loading phases
scripts/bsds.js         BSDS library loader (version, loadBsds, createBsds)
styles/                 global styles on the BSDS tokens
icons/                  local SVG/PNG icons (logo, store badges); other icons are BSDS icons
tools/bsds/             vendor-bsds.mjs (copies a library version) and icons.txt
docs/                   implementation docs (not served)
drafts/                 local test pages (git-ignored)
helix-query.yaml        query indexes (site pages, news)
```

The BSDS distribution is not on `main`: it lives in the orphan `vendor` branch (`vendor/bsds/<version>/`), served with CORS by the site's custom headers.

## Updating the BSDS library

See [Adapting BSDS components — Updating the library version](docs/bsds-adaptation.md#updating-the-library-version).

## Lighthouse SEO score

PageSpeed Insights reports **SEO 69** on `*.aem.page` and `*.aem.live` because the platform marks those domains `noindex`; it is expected to reach about 100 behind the production CDN. Details in [Testing and verification](docs/testing.md#lighthouse-and-seo).
