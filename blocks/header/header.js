import {
  getMetadata, buildBlock, decorateBlock, loadBlock,
} from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Header block: bsds-page-header built from the navigation fragment (/nav),
 * authored with sections and blocks:
 *   - header-brand block: the logo link
 *   - "Menu do cabeçalho" sections (label in data-label), one per menu, with a
 *     header-menu-group block per group (title, optional link, icon, links).
 *     Main menu: from 993px it opens as a panel with the groups in columns;
 *     below it, as the component's overlay with the groups as accordions.
 *     Sections placed in the top bar (data-placement="utilities") become its
 *     menus, such as Outros portais
 *   - header-tools block: links to external applications (search, login)
 *   - header-utility-links block: top bar links and social networks
 * Search and login are plain links: no application state lives in the page.
 */

const DEFAULT_LOGO = '/icons/logo-bradesco-seguros.svg';

/**
 * A decorative bsds-icon (hidden from assistive technology).
 * @param {string} icon the BSDS icon name
 * @param {object} props other properties
 * @returns {HTMLElement}
 */
const decorativeIcon = (icon, props = {}) => {
  const el = createBsds('bsds-icon', { icon, ...props });
  el.setAttribute('aria-hidden', 'true');
  return el;
};

/**
 * Converts "Menu do cabeçalho" sections of the /nav page (one per menu,
 * label in the section's data-label, groups as header-menu-group blocks) into
 * the navigation items of the BSDS components (`links` of bsds-page-header,
 * `config` of bsds-link-dropdown): menus, groups and links.
 * @param {Element[]} sections the menu sections
 * @param {string} prefix prefix of item values
 * @returns {object[]}
 */
function readMenuSections(sections, prefix = 'nav') {
  return sections.map((section, i) => ({
    label: section.dataset.label || '',
    value: `${prefix}-${i}`,
    config: [...section.querySelectorAll('.header-menu-group')].map((group, j) => {
      const title = group.querySelector('.header-menu-group-title');
      const a = title?.querySelector('a');
      const item = { label: title?.textContent.trim() || '', value: `${prefix}-${i}-${j}`, isBold: true };
      if (a) item.href = a.href;
      if (title?.dataset.icon) item.icon = title.dataset.icon;
      item.sub = [...group.querySelectorAll('.header-menu-group-links a')].map((link, k) => ({
        label: link.textContent.trim(), value: `${prefix}-${i}-${j}-${k}`, href: link.href,
      }));
      return item;
    }),
  }));
}

/**
 * Builds the logo property from the header-brand block (blocks/header-brand).
 * @param {Element} fragment the navigation fragment
 * @returns {object}
 */
function buildLogo(fragment) {
  const a = fragment.querySelector('.header-brand-link');
  const img = a?.querySelector('img');
  return {
    img: img?.src || `${window.hlx.codeBasePath}${DEFAULT_LOGO}`,
    alt: img?.alt || 'Bradesco Seguros',
    href: a?.href || '/',
  };
}

/**
 * Builds the slotted logo link. The component draws its own logo at 24px
 * high in its shadow root; the slot lets the site size it (60px, 40px on
 * narrow screens, as on the current site). The overlay menu keeps the
 * component logo from the `logo` property.
 * @param {object} logo the logo property
 * @returns {HTMLAnchorElement}
 */
function buildSlottedLogo(logo) {
  // BSDS adaptation (level 3): own logo link in the `logo` slot, sized by the block
  // (the component draws it 24px high)
  const a = document.createElement('a');
  a.slot = 'logo';
  a.className = 'header-logo';
  a.href = logo.href;
  const img = document.createElement('img');
  img.src = logo.img;
  img.alt = logo.alt;
  img.width = 220;
  img.height = 60;
  a.append(img);
  return a;
}

/**
 * Tool links from the header-tools block (blocks/header-tools).
 * @param {Element} fragment the navigation fragment
 * @returns {object[]} items with href, target, label and icon
 */
function readTools(fragment) {
  return [...fragment.querySelectorAll('.header-tools-list a')].map((a) => ({
    href: a.href, target: a.target, label: a.textContent.trim(), icon: a.dataset.icon,
  }));
}

/**
 * Builds the tool links (search, login) slotted into the header actions.
 * @param {object[]} items the tool links
 * @returns {HTMLElement|null}
 */
function buildTools(items) {
  if (!items.length) return null;
  const tools = document.createElement('div');
  tools.className = 'header-tools';
  // BSDS adaptation (level 3): search and login as labelled links in the `buttons` slot
  tools.slot = 'buttons';
  items.forEach(({
    href, target, label, icon,
  }) => {
    const link = document.createElement('a');
    link.className = 'header-tool';
    link.href = href;
    if (target) link.target = target;
    if (icon) {
      link.dataset.icon = icon;
      link.append(decorativeIcon(icon));
    }
    const text = document.createElement('span');
    text.className = 'header-tool-label';
    text.textContent = label;
    link.append(text);
    tools.append(link);
  });
  return tools;
}

/**
 * Builds the top utilities bar from the header-utility-links block (links and
 * social networks) and the "Menu do cabeçalho" sections placed in the bar
 * (menus as bsds-link-dropdown).
 * @param {Element} fragment the navigation fragment
 * @param {Element[]} menuSections the menu sections placed in the bar
 * @returns {HTMLElement}
 */
function buildUtilities(fragment, menuSections) {
  // BSDS adaptation (level 5): utilities bar has no BSDS component; own markup on tokens,
  // with bsds-link-dropdown (menus) and bsds-icon (social networks) configured inside (level 1)
  // the bar is always rendered (empty without content): its height is reserved in styles.css
  const bar = document.createElement('div');
  bar.className = 'header-utilities';
  const inner = document.createElement('div');
  inner.className = 'header-utilities-inner';
  bar.append(inner);

  const links = document.createElement('ul');
  links.className = 'header-utilities-links';
  const social = document.createElement('ul');
  social.className = 'header-utilities-social';

  fragment.querySelectorAll('.header-utility-links-list a').forEach((a) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = a.href;
    if (a.dataset.social) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', a.getAttribute('aria-label') || a.dataset.social.replace('icon-redes-', ''));
      link.append(decorativeIcon(a.dataset.social));
      li.append(link);
      social.append(li);
    } else {
      if (a.target) link.target = a.target;
      link.textContent = a.textContent.trim();
      li.append(link);
      links.append(li);
    }
  });
  readMenuSections(menuSections, 'util').forEach((item) => {
    const li = document.createElement('li');
    const dropdown = createBsds('bsds-link-dropdown', { config: item.config, value: item.value });
    dropdown.textContent = item.label;
    li.append(dropdown);
    links.append(li);
  });

  if (links.children.length) inner.append(links);
  if (social.children.length) inner.append(social);
  return bar;
}

const WIDE_MENU = '(width >= 993px)';

/*
 * BSDS adaptation (level 4): CSS adopted inside the shadow root
 * of each bsds-link-dropdown of the page header. Without a submenu (link mode, used to
 * open the block's panel) the component underlines the item label through an internal
 * rule and colors only the label of the active item, with no part or variable to
 * change either; the arrow size is also fixed internally (16px). The sheet removes the
 * underline, colors the label and the arrow of the item under the pointer or active
 * (open) in the component's active color and sets the arrow to 12px.
 * Depends on the internal class `bsds-has-empty-nav-list`, the `.link` label, the
 * `.button-inner bsds-icon` rule and the `--color-link-active` variable: check them
 * when updating the library.
 */
const itemSheet = new CSSStyleSheet();
// same selector as the internal underline rule, adopted after it
itemSheet.replaceSync(`
  :host(.bsds-has-empty-nav-list) .link { text-decoration: none; }
  :host(.bsds-has-empty-nav-list:hover),
  :host(.bsds-has-empty-nav-list.bsds-link-active) { color: var(--color-link-active); }
  :host(.bsds-has-empty-nav-list) .button-inner bsds-icon { font-size: 12px; }
`);
const styleItems = (pageHeader) => {
  pageHeader.shadowRoot?.querySelectorAll('bsds-link-dropdown').forEach((item) => {
    const root = item.shadowRoot;
    if (root && !root.adoptedStyleSheets.includes(itemSheet)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, itemSheet];
    }
  });
};

/**
 * Builds the desktop menu panels: one per top item with groups, the groups
 * in columns, each with its icon, a title (linked when authored) and links.
 * @param {object[]} links the parsed menu
 * @returns {Map<string, HTMLElement>} panels by top item value
 */
function buildMegamenu(links) {
  // BSDS adaptation (level 5): wide menu panel of the current site, own markup on
  // tokens, with bsds-icon configured inside (level 1); bsds-page-header renders
  // only a single-column dropdown with groups as accordions
  const el = (tag, className) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  };
  const link = ({ href, target, label }) => {
    const a = el('a');
    a.href = href || '#';
    if (target) a.target = target;
    a.textContent = label;
    return a;
  };
  const panels = new Map();
  links.filter((item) => item.config?.length).forEach((item) => {
    const panel = el('div', 'header-megamenu');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', item.label);
    panel.hidden = true;
    const inner = el('div', 'header-megamenu-inner');
    item.config.forEach((group) => {
      const title = el('p', 'header-megamenu-title');
      if (group.icon) title.append(decorativeIcon(group.icon, { color: 'primary' }));
      const label = group.href ? link(group) : el('span');
      label.classList.add('header-megamenu-label');
      label.textContent = group.label;
      title.append(label);
      const g = el('div', 'header-megamenu-group');
      g.append(title);
      if (group.sub?.length) {
        const ul = el('ul');
        ul.append(...group.sub.map((sub) => {
          const li = el('li');
          li.append(link(sub));
          return li;
        }));
        g.append(ul);
      }
      inner.append(g);
    });
    panel.append(inner);
    panels.set(item.value, panel);
  });
  return panels;
}

/**
 * Wires the desktop menu panels to bsds-page-header: from 993px the top items
 * are given without groups (the component renders them as buttons) and a
 * click opens the block's panel; below it the component keeps its overlay
 * menu with the groups as accordions. A panel closes on a second click,
 * Escape, a click outside the header bar and a change of breakpoint.
 * @param {Element} bar the fixed header bar
 * @param {Element} pageHeader the bsds-page-header
 * @param {object[]} links the parsed menu
 */
function wireMegamenu(bar, pageHeader, links) {
  const panels = buildMegamenu(links);
  if (!panels.size) return;
  bar.append(...panels.values());
  // BSDS adaptation (level 1): page dimmed under the open panel with bsds-backdrop
  // (opacity and position set in header.css; a click on it closes the panel)
  const backdrop = createBsds('bsds-backdrop', { visible: true, tappable: true });
  backdrop.hidden = true;
  bar.before(backdrop);
  const wide = window.matchMedia(WIDE_MENU);
  let openValue = null;
  // BSDS adaptation (level 1): top items without groups, rendered by the component as
  // buttons, with a down (or up, when open) arrow as the item icon; the open item is
  // `active` (its red color, also on hover, comes from the level 4 sheet)
  const desktopLinks = () => links.map((item) => {
    if (!panels.has(item.value)) return item;
    const { config, ...rest } = item;
    return {
      ...rest,
      icon: openValue === item.value ? 'icon-seta-cima-bold' : 'icon-seta-baixo-bold',
      active: openValue === item.value,
    };
  });
  const render = () => {
    pageHeader.links = wide.matches ? desktopLinks() : links;
    // the items may be created again on render: style them once the component has updated
    pageHeader.componentOnReady?.()
      .then(() => window.requestAnimationFrame(() => styleItems(pageHeader)));
  };
  // opens a panel (or closes the open one, with null); focus goes into it from the keyboard
  const setOpen = (value, byKeyboard = false) => {
    if (openValue) panels.get(openValue).hidden = true;
    openValue = value;
    if (value) panels.get(value).hidden = false;
    backdrop.hidden = !value;
    render();
    if (value && byKeyboard) panels.get(value).querySelector('a')?.focus();
  };
  backdrop.addEventListener('bsdsBackdropTap', () => setOpen(null));
  // the component's element of a top item, found by its label (the component is not changed)
  const itemElement = (value) => {
    const { label } = links.find((item) => item.value === value);
    return [...(pageHeader.shadowRoot?.querySelectorAll('bsds-link-dropdown') || [])]
      .find((node) => node.textContent.trim() === label);
  };

  let lastPointer = 0;
  let lastToggle = 0;
  bar.addEventListener('pointerdown', () => { lastPointer = Date.now(); });
  pageHeader.addEventListener('bsdsNavItemClick', (e) => {
    const value = e.detail?.value;
    if (!wide.matches || !panels.has(value)) return;
    // the item's event reaches the header twice (the component re-emits it): one toggle per click
    if (e.timeStamp - lastToggle < 50) return;
    lastToggle = e.timeStamp;
    setOpen(openValue === value ? null : value, Date.now() - lastPointer > 1000);
  });
  // Escape closes the panel and returns focus to the item that opened it
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !openValue) return;
    const value = openValue;
    setOpen(null);
    window.requestAnimationFrame(() => {
      const item = itemElement(value);
      (item?.shadowRoot?.querySelector('button, a') || item)?.focus();
    });
  });
  document.addEventListener('click', (e) => {
    if (openValue && !e.composedPath().includes(bar)) setOpen(null);
  });
  wide.addEventListener('change', () => setOpen(null));
  render();
}

/**
 * Hides the fixed header bar while scrolling down and shows it again on
 * scrolling up, below 1200px (on wider screens it always stays). It stays
 * visible near the top of the page, while the mobile menu is open and when
 * keyboard focus moves into it.
 * @param {Element} bar the fixed bar
 * @param {Element} pageHeader the bsds-page-header
 */
function hideOnScroll(bar, pageHeader) {
  const wide = window.matchMedia('(width >= 1200px)');
  const THRESHOLD = 4;
  let lastY = window.scrollY;
  let pending = false;
  const show = () => bar.classList.remove('header-bar-hidden');
  const update = () => {
    pending = false;
    const y = window.scrollY;
    const menuOpen = !!pageHeader.shadowRoot?.querySelector('.overlay');
    if (wide.matches || menuOpen || y <= bar.offsetHeight) show();
    else if (y > lastY + THRESHOLD) bar.classList.add('header-bar-hidden');
    else if (y < lastY - THRESHOLD) show();
    lastY = y;
  };
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(update);
  }, { passive: true });
  wide.addEventListener('change', show);
  bar.addEventListener('focusin', show);
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const [fragment] = await Promise.all([loadFragment(navPath), loadBsds()]);
  if (!fragment) return;

  const menuSections = [...fragment.querySelectorAll(':scope > .section')]
    .filter((section) => section.querySelector('.header-menu-group'));
  const inBar = (section) => section.dataset.placement === 'utilities';
  const links = readMenuSections(menuSections.filter((section) => !inBar(section)));
  const tools = buildTools(readTools(fragment));
  const logo = buildLogo(fragment);
  // BSDS adaptation (level 1): menu, groups and links as `links` (config/sub); overlay mobile menu
  const header = createBsds('bsds-page-header', {
    logo,
    links,
    menuAction: 'overlay',
    // the component renders its `buttons` slot only when this list is set;
    // the slotted links replace the default (icon-only, event-based) buttons
    buttons: tools ? [...tools.children].map((a) => ({
      icon: a.dataset.icon, ariaLabel: a.textContent.trim(), href: a.href,
    })) : [],
  });
  header.append(buildSlottedLogo(logo));
  if (tools) header.append(tools);

  const utilities = buildUtilities(fragment, menuSections.filter(inBar));
  // BSDS adaptation (level 3): utilities bar and page header in a bar fixed at the
  // top, as on the current site; below 1200px it hides while scrolling down
  const bar = document.createElement('div');
  bar.className = 'header-bar';
  bar.append(utilities, header);
  block.replaceChildren(bar);
  wireMegamenu(bar, header, links);
  hideOnScroll(bar, header);

  // breadcrumb below the page header, on pages that ask for it (height reserved in styles.css);
  // outside the fixed bar, so it scrolls with the page
  if (getMetadata('breadcrumb') === 'true') {
    const breadcrumb = buildBlock('breadcrumb', '');
    const wrapper = document.createElement('div');
    wrapper.className = 'header-breadcrumb';
    wrapper.append(breadcrumb);
    block.append(wrapper);
    decorateBlock(breadcrumb);
    await loadBlock(breadcrumb);
  }

  // BSDS adaptation (level 3): header height reserved in styles.css; block shown
  // after componentOnReady (no CLS)
  const rendered = [header, ...block.querySelectorAll('bsds-link-dropdown')]
    .map((el) => el.componentOnReady?.());
  await Promise.all(rendered);
}
