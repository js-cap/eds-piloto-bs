# Shadow DOM pitfalls

BSDS components are Stencil web components with shadow DOM; some render other components inside their own shadow root (`bsds-page-header` renders `bsds-link-dropdown`, which renders `bsds-button-native`). These are the problems met in this pilot and how they were handled.

## Styling

**Page CSS does not reach inside a component.** Selectors in the site's stylesheets never match elements in a shadow root; DevTools can edit an internal rule, but code cannot do the same from the page. Options, in order: properties and variants (level 1), tokens/CSS variables and documented `::part`s (level 2). Parts of a component nested inside another component are reachable only if the outer one re-exports them (`exportparts`); `bsds-page-header` does not.

**CSS variables do cross shadow boundaries** (they inherit), which is how the header removes the hover background: `--bsds-color-surface-alternative: transparent` on `bsds-page-header`. Scope such overrides to the block and to the breakpoint where they are needed, since every component inside inherits them.

**An internal fixed rule beats an inherited variable.** `bsds-icon` sizes itself with `--icon-size`, but `bsds-link-dropdown` sets `.button-inner bsds-icon { font-size: 16px }` internally, so setting the variable from outside changes nothing. Only a stylesheet inside the shadow root (level 4) can change it.

**An adopted stylesheet must win on specificity or order.** `.link { text-decoration: none }` did not override the internal `:host(.bsds-has-empty-nav-list) .link { text-decoration: underline }`. Repeat the internal selector: adopted sheets come after the component's own styles, so equal specificity wins.

**Components re-render.** Setting a property (for example `links` on `bsds-page-header`) can recreate the inner elements. Re-apply adopted sheets after each render (`componentOnReady()` then `requestAnimationFrame`), and check `adoptedStyleSheets.includes(sheet)` to avoid duplicates.

## Events

**`pointerover` did not reliably reach the host for elements deep inside nested shadow roots**; `pointermove` did. (The header no longer tracks hover in JavaScript: the color comes from `:host(:hover)` in the level 4 sheet.)

**The same component event can arrive twice.** A click on a `bsds-page-header` item delivered `bsdsNavItemClick` from the item and again re-emitted by the header. The panel toggle ignores a second event within 50 ms.

**`e.composedPath()`** crosses shadow boundaries: use it to tell whether a click happened inside the header bar (`composedPath().includes(bar)`), or which component element an event came from.

## Focus

- `:host(:focus-within)` matches whenever focus is inside, also after a mouse click, so a "focused" style stays after clicking.
- `:focus-visible` applies to the focused element itself, which can be a native button inside yet another component (`bsds-button-native`); it does not propagate to the outer host, so `:host(:focus-visible)` does not work.
- To return focus to a component's internal control (Escape in the header panel), find the element through the shadow roots and call `focus()` on its native button.

## Loading

- **Read component state through public properties or the DOM you own.** For example, the header checks whether the mobile overlay is open by looking for `.overlay` in the component's shadow root, a read-only dependency to re-check on library updates.
- **Cloning nodes requests their images.** `cloneNode(true)` on markup with `<img>` (for example icon spans decorated by `decorateIcons`) starts the downloads even if the clone is never attached. Read text without cloning.
- **Before a component is defined it has no size.** Reserve its height (`min-height`, `:not(:defined)` rules) to avoid layout shift, and await `componentOnReady()` when later code measures it.
