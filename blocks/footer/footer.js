import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import { loadBsds, createBsds, socialIcon } from '../../scripts/bsds.js';

/*
 * Footer block, built from the footer fragment (/footer).
 * Fragment sections, in order:
 *   1. institutional: groups of a heading and text (company, contact)
 *   2. links: groups of a heading followed by a list of links
 *   3. bottom bar: a copyright paragraph and a list of links; links to
 *      social networks become icons, the others are legal links
 * The bottom bar is bsds-footer-basic; the other parts have no BSDS
 * component and are styled on the library tokens.
 */

let groupId = 0;

/**
 * Splits default content into groups, each starting at a heading.
 * @param {Element} section the fragment section
 * @returns {Element[][]}
 */
function headingGroups(section) {
  const groups = [];
  section?.querySelectorAll('.default-content-wrapper > *').forEach((el) => {
    if (/^H[2-6]$/.test(el.tagName) || el.localName === 'bsds-section-heading' || !groups.length) groups.push([]);
    groups[groups.length - 1].push(el);
  });
  return groups.filter((g) => g.length);
}

/**
 * Removes the button decoration added to standalone links.
 * @param {Element} el the element to clean
 */
function plainLinks(el) {
  el.querySelectorAll('.button-container').forEach((p) => p.classList.remove('button-container'));
  el.querySelectorAll('a.button').forEach((a) => a.classList.remove('button', 'primary', 'secondary', 'accent'));
}

/**
 * Unwraps a heading from bsds-section-heading (added to h2 by decorateMain).
 * @param {Element} el the element
 * @returns {Element} the heading
 */
const unwrapHeading = (el) => (el.localName === 'bsds-section-heading' ? el.firstElementChild : el);

// BSDS adaptation (level 5): institutional info has no BSDS component; own markup on tokens
function buildInfo(section) {
  const info = document.createElement('div');
  info.className = 'footer-info';
  headingGroups(section).forEach((els) => {
    const item = document.createElement('div');
    item.className = 'footer-info-item';
    item.append(...els.map(unwrapHeading));
    plainLinks(item);
    info.append(item);
  });
  return info.children.length ? info : null;
}

// BSDS adaptation (level 5): link columns have no BSDS component; own markup on tokens
// (accordion below 900px)
function buildLinks(section) {
  const nav = document.createElement('nav');
  nav.className = 'footer-links';
  nav.setAttribute('aria-label', 'Mapa do site');
  headingGroups(section).forEach((els) => {
    const [first, ...rest] = els;
    const heading = unwrapHeading(first);
    if (!/^H[2-6]$/.test(heading.tagName)) return;
    const group = document.createElement('div');
    group.className = 'footer-group';
    groupId += 1;
    const listId = `footer-group-${groupId}`;

    // a static title on wide screens, an accordion toggle on narrow ones
    const title = document.createElement('span');
    title.className = 'footer-group-title';
    title.textContent = heading.textContent.trim();
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'footer-group-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', listId);
    toggle.textContent = title.textContent;
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
    });
    heading.replaceChildren(title, toggle);

    const content = document.createElement('div');
    content.className = 'footer-group-content';
    content.id = listId;
    content.append(...rest);
    plainLinks(content);
    group.append(heading, content);
    nav.append(group);
  });
  return nav.children.length ? nav : null;
}

function buildBottom(section) {
  if (!section) return null;
  const links = [];
  const social = [];
  section.querySelectorAll('a').forEach((a) => {
    const label = a.textContent.trim();
    const icon = socialIcon(a);
    if (icon) {
      social.push({
        href: a.href, icon, label, ariaLabel: label || icon.replace('icon-redes-', ''), target: '_blank',
      });
    } else {
      links.push({ href: a.href, label, target: a.target || undefined });
    }
  });
  // BSDS adaptation (level 1): legal and social links as the `content` property
  const footer = createBsds('bsds-footer-basic', { content: { links, social } });
  const copyright = [...section.querySelectorAll('p')].find((p) => !p.querySelector('a'));
  if (copyright) {
    const slot = document.createElement('p');
    // BSDS adaptation (level 3): copyright paragraph in the `copyright` slot
    slot.slot = 'copyright';
    slot.innerHTML = copyright.innerHTML;
    footer.append(slot);
  }
  return footer;
}

// BSDS adaptation (level 5): back-to-top link has no BSDS component; own link with bsds-icon
function buildBackToTop() {
  const wrapper = document.createElement('div');
  wrapper.className = 'footer-top-link';
  const a = document.createElement('a');
  a.href = '#';
  a.textContent = 'Voltar ao topo';
  const icon = createBsds('bsds-icon', { icon: 'icon-seta-cima' });
  icon.setAttribute('aria-hidden', 'true');
  a.prepend(icon);
  a.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelector('header a, header button')?.focus({ preventScroll: true });
  });
  wrapper.append(a);
  return wrapper;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const [fragment] = await Promise.all([loadFragment(footerPath), loadBsds()]);
  if (!fragment) return;

  const [infoSection, linksSection, bottomSection] = fragment.querySelectorAll(':scope > .section');
  const main = document.createElement('div');
  main.className = 'footer-main';
  main.append(...[buildInfo(infoSection), buildLinks(linksSection), buildBackToTop()]
    .filter(Boolean));

  const bottom = buildBottom(bottomSection);
  block.replaceChildren(...[main, bottom].filter(Boolean));
  await bottom?.componentOnReady?.();
}
