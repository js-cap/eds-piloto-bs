# Adapting BSDS components

When a BSDS component (or a global rule of the library) does not match what the page needs, apply the **lowest level** of this ladder that solves it. The levels are ordered by two criteria: cohesion with the Design System (how much of the result still comes from the library) and coupling to internal details (how likely a library update breaks it). Between levels 4 and 5, cohesion wins: styling a real component beats rebuilding it.

| Level | Name | What it means | Examples in this repo |
|---|---|---|---|
| 1 | Configuration | Properties, attributes, slots, color and variant of the component | `bsds-banner` image properties (`hero`), `bsds-select` options (`product-selector`), menu items `icon`/`active` (`header`), `bsds-backdrop` `visible`/`tappable` |
| 2 | Public hooks and global CSS | Library tokens and CSS variables, documented `::part`s, with selectors scoped to the block; a global library rule overridden in the site's global CSS | dark gradient through `bsds-image-card::part(card)` (`cards`); `--bsds-color-surface-alternative` transparent in the header; `html:root { height: auto }` |
| 3 | Composition | Own content and style around the component or in its slots | authored content in the `bsds-banner` slot; slotted logo and tools in `bsds-page-header`; fixed header bar around the component |
| 4 | Style in the internal shadow DOM | A stylesheet adopted inside the component's shadow root, when the internal rule has no public part or variable | `bsds-link-dropdown` items of the header: no underline, active color on hover, 12 px arrows |
| 5 | Own block or style on the tokens | No component exists, the component lacks the structure, or default content does not instantiate it | `columns`, header megamenu panel, top utilities bar, footer columns, text links styled as buttons |

Never change the library files or the components' JavaScript.

## Marking adaptations in code

Every adaptation carries a comment at the place it is applied:

```js
// BSDS adaptation (level 1): items as bsds-quick-access-item children with href
```

```css
/* BSDS adaptation (level 2): dark gradient through the documented `card` part */
```

Search the code for `BSDS adaptation (level` to list them all.

## Level 4 cases and their internal dependencies

A level 4 stylesheet depends on internals the library may change without notice. Each case lists them in its code comment, and they are checked on every library update.

| Where | Component | Internal dependencies |
|---|---|---|
| `blocks/header/header.js` (`itemSheet`, applied by `styleItems`) | `bsds-link-dropdown` items rendered by `bsds-page-header` in link mode | class `bsds-has-empty-nav-list` on the host, label `.link`, rule `.button-inner bsds-icon` (icon size), variable `--color-link-active` |

How it is applied: a `CSSStyleSheet` adopted into each item's `shadowRoot.adoptedStyleSheets`, repeating the internal selector so it wins on order; re-applied after each render of the header, because items can be recreated. See [shadow-dom-pitfalls.md](shadow-dom-pitfalls.md).

## Updating the library version

1. Vendor the new version: `node tools/bsds/vendor-bsds.mjs <x.y.z>` and publish it to the `vendor` branch (see [architecture.md](architecture.md)).
2. Change `BSDS_VERSION` in `scripts/bsds.js`.
3. Check every level 4 dependency listed above (search the new chunks for the class and selector names).
4. Check level 1–2 adaptations whose comments say what to verify (property names, parts, tokens).
5. Run the browser checks of [testing.md](testing.md) on both pages, desktop and mobile.
