# EDS pilot — Bradesco Seguros institutional portal

Pilot of the Bradesco Seguros institutional portal (home and Seguro Patrimonial pages) on Edge Delivery Services with AEM authoring (Universal Editor), based on [aem-boilerplate-xwalk](https://github.com/adobe-rnd/aem-boilerplate-xwalk). Blocks render the components of the BS Design System library (BSDS Lib Component), loaded from the `vendor` branch (`scripts/bsds.js`); where the library has no component, blocks are styled on its tokens.

## Environments
- Preview: https://main--eds-piloto-bs--js-cap.aem.page/
- Live: https://main--eds-piloto-bs--js-cap.aem.live/

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on [www.aem.live](https://www.aem.live/docs/), more specifically:
1. [AEM Authoring](https://www.aem.live/docs/aem-authoring)
2. [Universal Editor Tutorial](https://www.aem.live/developer/ue-tutorial)
3. [Component Model Definitions](https://www.aem.live/developer/component-model-definitions)
4. [Authoring Path Mapping](https://www.aem.live/developer/authoring-path-mapping)

## Prerequisites

- nodejs 20 or newer
- AEM Cloud Service release 2026.4 or newer

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Lighthouse SEO score on preview and live

The PageSpeed Insights check on `*.aem.page` and `*.aem.live` reports **SEO 69**. This is the platform, not the site code: only the `is-crawlable` audit fails (weight 4.04 of about 13, roughly 31% of the score), and every other SEO audit passes (title, meta description, HTTP status, link text, crawlable links, valid robots.txt, image alt, hreflang, canonical). Measured with Lighthouse 13.7.0 on 2026-12-04, on the branch preview home page.

The audit fails because:

- every response from `*.aem.page` and `*.aem.live` carries `x-robots-tag: noindex, nofollow`;
- the default `robots.txt` of those domains disallows crawlers.

Both are intentional, to keep the platform domains out of search results and avoid duplicate content with the production domain ([Best Practices for Handling Robots](https://www.aem.live/docs/robots)). The header is removed for requests coming from a configured production CDN ([Network profile](https://www.aem.live/docs/network-profile)); the Akamai setup includes a rule that removes `X-Robots-Tag` ([BYO CDN: Akamai setup](https://www.aem.live/docs/byo-cdn-akamai-setup)).

So 69 is the ceiling while the site is served only from the platform domains. Behind the production CDN, with the site's own `robots.txt`, the SEO score is expected to reach about 100. A lower score on preview means another SEO audit is failing and should be checked.
