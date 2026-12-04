# Header

The header is the `header` block (`blocks/header/`), built from the `/nav` page (or the page metadata `nav`). It renders `bsds-page-header` and adds what the component does not offer: a megamenu panel on desktop, the top utilities bar, a fixed bar that follows the scroll, and the breadcrumb.

## Authoring the `/nav` page

`/nav` is authored with sections and blocks with fields; there is no rich text to structure by hand.

| Part | Universal Editor | Fields | Markup the header reads |
|---|---|---|---|
| Brand | block "Marca do cabeçalho" (`header-brand`) | logo (optional; default `/icons/logo-bradesco-seguros.svg`), brand name (alt text), link | `a.header-brand-link > img` |
| Main menu | one section "Menu do cabeçalho" (`header-menu`) per top item | label; position "Menu principal" | section with `data-label` |
| Group | block "Grupo do menu" (`header-menu-group`), only inside that section | title, title link (optional), icon (curated select) | `p.header-menu-group-title[data-icon] > (bsds-icon) a\|span` |
| Group link | item "Link" (`header-menu-link`) | label, link | `ul.header-menu-group-links > li > a` |
| Search, login | block "Atalhos do cabeçalho" (`header-tools`), items "Atalho" | label, link, icon (curated select) | `ul.header-tools-list > li > a[data-icon]` |
| Top bar links, social networks | block "Links da barra superior" (`header-utility-links`) | label, link (social networks recognized by domain, `socialIcon`) | `ul.header-utility-links-list > li > a[data-social]` |
| Top bar menus (Outros portais) | section "Menu do cabeçalho" with position "Barra superior" | label; groups as above | section with `data-label` and `data-placement="utilities"` |

Why sections: Edge Delivery allows one level of nesting (section → block → items), so a three-level menu (menu → group → link) becomes a section type per menu, a block per group and an item per link ([Content modeling for AEM authoring projects](https://www.aem.live/developer/component-model-definitions)). Section fields are rendered as `data-*` attributes on the section element.

### Decoration order

`loadFragment` decorates `/nav` and **runs its blocks** before the header reads it. So the `header-*` blocks transform their rows into the stable markup above, and the header reads that markup, not the raw rows. The same markup is the authors' preview on `/nav` (`header-menu-group.css` lays the groups of each menu out in a grid under the menu label).

A side effect: every page loads the JS and CSS of the `header-*` blocks in the lazy phase (small files).

## Building the header (`blocks/header/header.js`)

1. `readMenuSections` turns the menu sections into the `links` structure of the BSDS navigation components: `{ label, value, config: [{ label, value, href, icon, isBold, sub: [{ label, value, href }] }] }`. Main menu sections go to `bsds-page-header`; sections with `data-placement="utilities"` become `bsds-link-dropdown`s in the top bar (`buildUtilities`).
2. `readTools` + `buildTools`: search and login become labelled links in the component's `buttons` slot (level 3); the `buttons` property is also set, because the component renders the slot only when it is.
3. `buildLogo` + `buildSlottedLogo`: own logo link in the `logo` slot, sized by the block (the component draws it at 24 px).
4. The utilities bar and `bsds-page-header` go into a `.header-bar` fixed at the top; the breadcrumb (when the page metadata sets `breadcrumb=true`) stays below it, in the flow.

### Desktop menu panel (from 993 px)

`bsds-page-header` only renders a single-column dropdown with groups as accordions. On desktop (`WIDE_MENU`), `wireMegamenu`:

- passes the top items **without groups** (the component renders them as buttons, "link mode") with an arrow icon (`icon-seta-baixo-bold`, `icon-seta-cima-bold` when open) and `active` on the open item;
- listens to `bsdsNavItemClick` and opens the block's own panel (`buildMegamenu`, level 5): groups in 4 columns, `bsds-icon` in the primary color, title link, links with a divider and a red bar that grows on hover, red border at the bottom;
- dims the page with `bsds-backdrop` (level 1; position and 60% opacity in `header.css`); a tap on it closes the panel;
- closes on a second click, Escape (focus returns to the item), a click outside the bar and a breakpoint change;
- from the keyboard, Enter opens the panel and moves focus to its first link.

Below 993 px the component's overlay menu is used, with the groups as accordions (`links` with `config`). The overlay draws no group icons and its group titles open the accordion (no title link).

### Item styling (level 4)

In link mode the component underlines the item and colors only the label of the active item. `itemSheet` (adopted into each item's shadow root by `styleItems`) removes the underline, colors label and arrow on hover and when active, and sets the arrow to 12 px. Its internal dependencies are listed in [bsds-adaptation.md](bsds-adaptation.md). The hover background is removed at level 2 (`--bsds-color-surface-alternative: transparent` on `bsds-page-header`).

Keyboard focus keeps the component's own focus ring (no red): `:focus-within` would also match after mouse clicks, and `:focus-visible` does not reach the item host ([shadow-dom-pitfalls.md](shadow-dom-pitfalls.md)).

### Fixed bar

- `.header-bar` is `position: fixed`; the `<header>` element keeps its height in the flow (`styles/styles.css`), so nothing shifts.
- `hideOnScroll`: below 1200 px the bar slides up while scrolling down and comes back on scrolling up, near the top, with the mobile menu open and when keyboard focus enters it. No transition with reduced motion. The transform applies only while hidden, because a transform would become the containing block of the overlay menu.
- A 4 px red line sits at the bottom of the bar (`::after`, inside the reserved height); while a panel is open it moves to the panel (`:has()` in `header.css`).
- From 1200 px, anchors land below the bar (`scroll-padding-top` in `styles.css`).

## Intentional differences from the current site

- Top items keep the component's focus ring for keyboard focus (no red color).
- Panel dividers use the library's divider token (`#e2e2e3`; the current site uses `#d4d3d8`).
- The mobile overlay has no group icons or group title links.
