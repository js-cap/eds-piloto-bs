# Testing and verification

## Toolchain

- **Node 24** (tested). With Node 18, `stylelint` fails to start (`import … with { type: 'json' }`), so `npm run lint` breaks; use Node 20 or newer, 24 recommended (`nvm use 24`).
- `npm run lint` (ESLint with the xwalk model rules + Stylelint) before every commit.
- `npm run build:json` after changing any `_*.json` model.

## Local server with draft pages

```sh
npx -y @adobe/aem-cli up --no-open --html-folder drafts
```

- `drafts/` holds static test pages (`drafts/home.html`, `drafts/seguro-patrimonial.html`…) in the same markup Edge Delivery serves. It is **git-ignored**: drafts are local only, with images under `drafts/media/`.
- The local server serves the working copy's code, so uncommitted block changes show up immediately.
- To test the header against a local `/nav`, put the fragment in `drafts/nav.plain.html` and add `<meta name="nav" content="/drafts/nav">` to the draft page.
- Content the drafts do not have (for example news pages) can be mocked in a browser test by intercepting requests (see below).

## Browser checks

Check every visual change in a real browser at **desktop (1280–1440 px) and mobile (390 px)** widths. A scripted headless browser (Puppeteer or Playwright with the system Chrome) makes these checks repeatable:

```js
// collect layout shifts, failed requests and page errors
await page.evaluateOnNewDocument(() => {
  window.shifts = [];
  new PerformanceObserver((list) => list.getEntries()
    .forEach((e) => { if (!e.hadRecentInput) window.shifts.push(e.value); }))
    .observe({ type: 'layout-shift', buffered: true });
});
page.on('response', (r) => { if (r.status() >= 400) console.log(r.status(), r.url()); });
page.on('pageerror', (e) => console.log('pageerror', e.message));

// mock an index the drafts do not have
await page.setRequestInterception(true);
page.on('request', (r) => (new URL(r.url()).pathname === '/drafts/noticias/query-index.json'
  ? r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [/* … */] }) })
  : r.continue()));
```

What to check:

- no failed requests (404) and no page errors;
- no layout shift caused by the change (reserve heights for components before they render);
- interactive behaviour with the mouse **and the keyboard** (Tab, Enter, Escape; focus position after closing);
- elements inside BSDS components: reach them through `shadowRoot` (`document.querySelector('bsds-page-header').shadowRoot…`).

Pitfalls of scripted checks:

- A screenshot with `clip` can resize the viewport for a moment. That fires `matchMedia` changes, and the header closes an open menu panel on a breakpoint change. Take full-viewport screenshots when testing open states.
- Fast synthetic clicks can expose double events that a person never triggers; wait a few hundred milliseconds between steps.

## Comparing with the current site

The current site (`www.bradescoseguros.com.br/clientes`) shows its mobile header to automated browsers, because it decides by the screen size. To see the desktop megamenu, override the screen size and set a regular user agent before loading:

```js
await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
await page.evaluateOnNewDocument(() => {
  Object.defineProperty(screen, 'width', { get: () => 1440 });
  Object.defineProperty(screen, 'availWidth', { get: () => 1440 });
});
```

Measure with `getComputedStyle` (sizes, colors, borders) rather than eyeballing screenshots.

## After publishing

- Code reaches `https://main--eds-piloto-bs--js-cap.aem.page/` and `.aem.live` a few seconds after a push to `main` (feature branches: `https://<branch>--eds-piloto-bs--js-cap.aem.page/`).
- Published content can take a minute or two. Responses are compressed: use `curl --compressed` and a cache-busting query (`?ck=1`) when checking for a string.
- Check the page in the browser again, on `aem.live`.

## Lighthouse and SEO

The PageSpeed Insights check runs in CI on each push (PR checks: `gh pr checks`). On `*.aem.page` and `*.aem.live` it reports **SEO 69**, and that is the platform, not the site code: only the `is-crawlable` audit fails (weight 4.04 of about 13), because those domains send `x-robots-tag: noindex, nofollow` and a disallowing `robots.txt` on purpose ([Best Practices for Handling Robots](https://www.aem.live/docs/robots)). The header is removed for requests from a configured production CDN ([Network profile](https://www.aem.live/docs/network-profile); the Akamai setup includes a rule that removes it, [BYO CDN: Akamai setup](https://www.aem.live/docs/byo-cdn-akamai-setup)). Behind the production CDN, with the site's own `robots.txt`, the score is expected to reach about 100. A score below 69 on preview means another SEO audit is failing. Measured with Lighthouse 13.7.0 on 2026-12-04.
