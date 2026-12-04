import {
  getMetadata, buildBlock, decorateBlock, loadBlock,
} from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import { loadBsds, createBsds, socialIcon } from '../../scripts/bsds.js';

/*
 * Header block: bsds-page-header built from the navigation fragment (/nav).
 * Fragment sections, in order:
 *   1. brand: a link to the home page, optionally with the logo image
 *   2. sections: a list; an item with a nested list opens a menu, and an item
 *      of that list with its own nested list is a group of links
 *   3. tools: links to external applications (search, login), each in its
 *      own paragraph or list item; an icon may be set with :icon-name:
 *   4. utilities (optional): the top bar, a list of links (an item with a
 *      nested list opens a menu) and social network links
 * Search and login are plain links: no application state lives in the page.
 */

const DEFAULT_LOGO = '/icons/logo-bradesco-seguros.svg';

/**
 * Text of a list item without its nested list.
 * @param {HTMLLIElement} li the list item
 * @returns {string}
 */
function itemLabel(li) {
  const a = li.querySelector(':scope > a, :scope > p > a');
  if (a) return a.textContent.trim();
  const clone = li.cloneNode(true);
  clone.querySelectorAll('ul, ol').forEach((l) => l.remove());
  return clone.textContent.trim();
}

/**
 * Link properties of a list item, for the BSDS navigation components.
 * @param {HTMLLIElement} li the list item
 * @param {string} value unique value of the item
 * @returns {object}
 */
function itemLink(li, value) {
  const item = { label: itemLabel(li), value };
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
 * Builds the tool links (search, login) slotted into the header actions.
 * @param {Element} section the tools section
 * @returns {HTMLElement|null}
 */
function buildTools(section) {
  const links = [...(section?.querySelectorAll('a') || [])];
  if (!links.length) return null;
  const tools = document.createElement('div');
  tools.className = 'header-tools';
  // BSDS adaptation (level 3): search and login as labelled links in the `buttons` slot
  tools.slot = 'buttons';
  links.forEach((a) => {
    const iconSpan = a.querySelector('span.icon');
    const iconName = iconSpan && [...iconSpan.classList].find((c) => c.startsWith('icon-') && c !== 'icon');
    iconSpan?.remove();
    const label = a.textContent.trim();
    const link = document.createElement('a');
    link.className = 'header-tool';
    link.href = a.href;
    if (a.target) link.target = a.target;
    if (iconName) {
      // :nav-busca: gives icon-nav-busca, the BSDS name; :icon-nav-busca: works too
      link.dataset.icon = iconName.startsWith('icon-icon-') ? iconName.substring(5) : iconName;
      const icon = createBsds('bsds-icon', { icon: link.dataset.icon });
      icon.setAttribute('aria-hidden', 'true');
      link.append(icon);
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
  // BSDS adaptation (level 4): utilities bar has no BSDS component; own markup on tokens,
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
    const i = createBsds('bsds-icon', { icon });
    i.setAttribute('aria-hidden', 'true');
    link.append(i);
    li.append(link);
    social.append(li);
  });

  if (links.children.length) inner.append(links);
  if (social.children.length) inner.append(social);
  return bar;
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
  const [brand, nav, toolsSection, utilitiesSection] = sections;

  const tools = buildTools(toolsSection);
  const logo = buildLogo(brand);
  // BSDS adaptation (level 1): menu, groups and links as `links` (config/sub); overlay mobile menu
  const header = createBsds('bsds-page-header', {
    logo,
    links: parseMenu(nav?.querySelector('ul, ol')),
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
