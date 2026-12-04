import {
  getMetadata, buildBlock, decorateBlock, loadBlock,
} from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import { loadBsds, createBsds, socialIcon } from '../../scripts/bsds.js';

/*
 * Header block: bsds-page-header built from the navigation fragment (/nav).
 * Fragment sections:
 *   - brand (first section): a link to the home page, optionally with the logo image
 *   - menu: one "Menu do cabeçalho" section per top item (label in the section
 *     metadata), with a header-menu-group block per group (title, optional
 *     link, icon and links). From 993px the menu opens as a panel with the
 *     groups in columns; below it, as the component's overlay with the groups
 *     as accordions
 *   - tools: a header-tools block, links to external applications (search,
 *     login) with label, link and icon
 *   - utilities (optional, last section): the top bar, a list of links (an
 *     item with a nested list opens a menu) and social network links
 * Legacy /nav (still read): brand, menu as a nested list (a group label may
 * start with :icon-name:), tools as links with :icon-name:, utilities, in this
 * order.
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
 * Text of a list item without its nested list.
 * @param {HTMLLIElement} li the list item
 * @returns {string}
 */
function itemLabel(li) {
  const a = li.querySelector(':scope > a, :scope > p > a');
  if (a) return a.textContent.trim();
  // own text without the nested list
  return [...li.childNodes]
    .filter((n) => !(n.nodeType === Node.ELEMENT_NODE && /^(UL|OL)$/.test(n.nodeName)))
    .map((n) => n.textContent)
    .join('')
    .trim();
}

/**
 * BSDS icon name of an icon span (:nav-busca: gives icon-nav-busca;
 * :icon-nav-busca: works too).
 * @param {Element} span the span.icon element
 * @returns {string|undefined}
 */
function iconName(span) {
  const name = span && [...span.classList].find((c) => c.startsWith('icon-') && c !== 'icon');
  if (!name) return undefined;
  return name.startsWith('icon-icon-') ? name.substring(5) : name;
}

/**
 * Icon of a list item's own label (not of its nested list).
 * @param {HTMLLIElement} li the list item
 * @returns {string|undefined}
 */
function itemIcon(li) {
  const label = li.querySelector(':scope > a, :scope > p') || li;
  const span = label.querySelector(':scope > span.icon, :scope > a > span.icon')
    || li.querySelector(':scope > span.icon');
  return iconName(span);
}

/**
 * Link properties of a list item, for the BSDS navigation components.
 * @param {HTMLLIElement} li the list item
 * @param {string} value unique value of the item
 * @returns {object}
 */
function itemLink(li, value) {
  const item = { label: itemLabel(li), value };
  const icon = itemIcon(li);
  if (icon) item.icon = icon;
  const a = li.querySelector(':scope > a, :scope > p > a');
  if (a) {
    item.href = a.href;
    if (a.target) item.target = a.target;
    if (a.target === '_blank') item.rel = 'noopener noreferrer';
  }
  return item;
}

const subList = (li) => li.querySelector(':scope > ul, :scope > ol');

/**
 * Converts the authored menu list into the `links` property of
 * bsds-page-header: top items, groups (accordions) and links.
 * @param {Element} list the top-level list
 * @param {string} prefix prefix of item values
 * @returns {object[]}
 */
export function parseMenu(list, prefix = 'nav') {
  if (!list) return [];
  return [...list.children].map((li, i) => {
    const item = itemLink(li, `${prefix}-${i}`);
    const groups = subList(li);
    if (!groups) return item;
    item.config = [...groups.children].map((gli, j) => {
      const group = itemLink(gli, `${prefix}-${i}-${j}`);
      const links = subList(gli);
      if (!links) return group;
      group.isBold = true;
      group.sub = [...links.children].map((lli, k) => itemLink(lli, `${prefix}-${i}-${j}-${k}`));
      return group;
    });
    delete item.href;
    return item;
  });
}

/**
 * Converts the "Menu do cabeçalho" sections of the /nav page (one per top
 * item, label in the section metadata, groups as header-menu-group blocks)
 * into the `links` property of bsds-page-header, as parseMenu does for the
 * legacy nested list.
 * @param {Element[]} sections the menu sections
 * @returns {object[]}
 */
function readMenuSections(sections) {
  return sections.map((section, i) => ({
    label: section.dataset.label || '',
    value: `nav-${i}`,
    config: [...section.querySelectorAll('.header-menu-group')].map((group, j) => {
      const title = group.querySelector('.header-menu-group-title');
      const a = title?.querySelector('a');
      const item = { label: title?.textContent.trim() || '', value: `nav-${i}-${j}`, isBold: true };
      if (a) item.href = a.href;
      if (title?.dataset.icon) item.icon = title.dataset.icon;
      item.sub = [...group.querySelectorAll('.header-menu-group-links a')].map((link, k) => ({
        label: link.textContent.trim(), value: `nav-${i}-${j}-${k}`, href: link.href,
      }));
      return item;
    }),
  }));
}

/**
 * Builds the logo property from the brand section.
 * @param {Element} section the brand section
 * @returns {object}
 */
function buildLogo(section) {
  const a = section?.querySelector('a');
  const img = section?.querySelector('img');
  return {
    img: img?.src || `${window.hlx.codeBasePath}${DEFAULT_LOGO}`,
    alt: img?.alt || a?.textContent.trim() || 'Bradesco Seguros',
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
 * Tool links from the legacy tools section: links with a :name: icon.
 * @param {Element} section the tools section
 * @returns {object[]} items with href, target, label and icon
 */
function legacyTools(section) {
  return [...(section?.querySelectorAll('a') || [])].map((a) => {
    const iconSpan = a.querySelector('span.icon');
    const icon = iconName(iconSpan);
    iconSpan?.remove();
    return {
      href: a.href, target: a.target, label: a.textContent.trim(), icon,
    };
  });
}

/**
 * Tool links from the header-tools block (blocks/header-tools).
 * @param {Element} section the section holding the block
 * @returns {object[]} items with href, target, label and icon
 */
function blockTools(section) {
  return [...(section?.querySelectorAll('.header-tools-list a') || [])].map((a) => ({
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
 * Builds the top utilities bar: links, menus (bsds-link-dropdown) and
 * social network icons.
 * @param {Element} section the utilities section
 * @returns {HTMLElement}
 */
function buildUtilities(section) {
  // BSDS adaptation (level 5): utilities bar has no BSDS component; own markup on tokens,
  // with bsds-link-dropdown (menus) and bsds-icon (social networks) configured inside (level 1)
  const bar = document.createElement('div');
  bar.className = 'header-utilities';
  const inner = document.createElement('div');
  inner.className = 'header-utilities-inner';
  bar.append(inner);

  const links = document.createElement('ul');
  links.className = 'header-utilities-links';
  const social = document.createElement('ul');
  social.className = 'header-utilities-social';

  // the bar is always rendered (empty without the section): its height is
  // reserved in styles.css before the block loads
  if (!section) return bar;
  const list = section.querySelector('ul, ol');
  parseMenu(list, 'util').forEach((item) => {
    const li = document.createElement('li');
    if (item.config) {
      const dropdown = createBsds('bsds-link-dropdown', { config: item.config, value: item.value });
      dropdown.textContent = item.label;
      li.append(dropdown);
    } else if (item.href) {
      const a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      li.append(a);
    }
    links.append(li);
  });

  section.querySelectorAll('a').forEach((a) => {
    const icon = socialIcon(a);
    if (!icon || (list && list.contains(a))) return;
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = a.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', a.textContent.trim() || a.title || icon.replace('icon-redes-', ''));
    link.append(decorativeIcon(icon));
    li.append(link);
    social.append(li);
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

  const sections = [...fragment.querySelectorAll(':scope > .section')];
  let brand;
  let utilitiesSection;
  let links;
  let tools;
  const menuSections = sections.filter((section) => section.querySelector('.header-menu-group'));
  if (menuSections.length) {
    // the menu as "Menu do cabeçalho" sections and the tools as a header-tools block;
    // of the other sections, the first is the brand and the last the utilities bar
    links = readMenuSections(menuSections);
    const toolsSection = sections.find((section) => section.querySelector('.header-tools-list'));
    tools = buildTools(blockTools(toolsSection));
    const others = sections.filter((s) => !menuSections.includes(s) && s !== toolsSection);
    [brand] = others;
    utilitiesSection = others.length > 1 ? others.at(-1) : undefined;
  } else {
    // legacy /nav: brand, menu as a nested list, tools, utilities, in this order
    const [brandSection, nav, toolsSection, utilities] = sections;
    brand = brandSection;
    utilitiesSection = utilities;
    tools = buildTools(legacyTools(toolsSection));
    links = parseMenu(nav?.querySelector('ul, ol'));
    // icons are read from the :name: spans: drop them from the menu labels
    nav?.querySelectorAll('span.icon').forEach((span) => span.remove());
  }
  const logo = buildLogo(brand);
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

  const utilities = buildUtilities(utilitiesSection);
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
