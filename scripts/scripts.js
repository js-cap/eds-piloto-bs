import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  getMetadata,
} from './aem.js';
import { loadBsds, loadBsdsStyles, createBsds } from './bsds.js';

/**
 * Moves all the attributes from a given elmenet to another given element.
 * @param {Element} from the element to copy attributes from
 * @param {Element} to the element to copy attributes to
 */
export function moveAttributes(from, to, attributes) {
  if (!attributes) {
    // eslint-disable-next-line no-param-reassign
    attributes = [...from.attributes].map(({ nodeName }) => nodeName);
  }
  attributes.forEach((attr) => {
    const value = from.getAttribute(attr);
    if (value) {
      to?.setAttribute(attr, value);
      from.removeAttribute(attr);
    }
  });
}

/**
 * Move instrumentation attributes from a given element to another given element.
 * @param {Element} from the element to copy attributes from
 * @param {Element} to the element to copy attributes to
 */
export function moveInstrumentation(from, to) {
  moveAttributes(
    from,
    to,
    [...from.attributes]
      .map(({ nodeName }) => nodeName)
      .filter((attr) => attr.startsWith('data-aue-') || attr.startsWith('data-richtext-')),
  );
}

/**
 * load the BSDS stylesheet (Bradesco Sans font faces and tokens)
 * and set a session storage flag
 */
async function loadFonts() {
  await loadBsdsStyles();
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks() {
  try {
    // TODO: add auto block, if needed
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
export function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Wraps the section headings of default content (h2 outside blocks)
 * in bsds-section-heading, the BSDS heading with the red bar.
 * @param {Element} main The main container element
 */
// BSDS adaptation (level 3): authored h2 placed in the bsds-section-heading slot
export function decorateSectionHeadings(main) {
  main.querySelectorAll('.default-content-wrapper > h2').forEach((h) => {
    if (h.parentElement.localName === 'bsds-section-heading') return;
    const heading = document.createElement('bsds-section-heading');
    heading.setAttribute('color', 'primary');
    h.replaceWith(heading);
    heading.append(h);
  });
}

// icons served from /icons in this repository; any other :name: is a BSDS icon
const LOCAL_ICONS = ['search', 'logo-bradesco-seguros'];

/**
 * Decorates :name: icons (span.icon) that are BSDS icons as bsds-icon, so the
 * default decoration does not request /icons/<name>.svg files that do not
 * exist; local icons are left to it. The span keeps its icon-<name> class.
 * @param {Element} main The container element
 */
// BSDS adaptation (level 1): authored icons rendered as bsds-icon
export function decorateBsdsIcons(main) {
  main.querySelectorAll('span.icon').forEach((span) => {
    if (span.hasChildNodes()) return;
    const name = [...span.classList].find((c) => c.startsWith('icon-'))?.substring(5);
    if (!name || LOCAL_ICONS.includes(name)) return;
    const icon = createBsds('bsds-icon', { icon: name.startsWith('icon-') ? name : `icon-${name}` });
    icon.setAttribute('aria-hidden', 'true');
    span.append(icon);
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateBsdsIcons(main);
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
  decorateSectionHeadings(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'pt-BR';
  decorateTemplateAndTheme();
  // reserve the breadcrumb height before the header loads (no CLS)
  if (getMetadata('breadcrumb') === 'true') document.body.classList.add('breadcrumb-enabled');
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load the BSDS styles */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
  // register the BSDS components used in default content (blocks load them on their own)
  if (main.querySelector('bsds-section-heading, bsds-icon')) loadBsds();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  // eslint-disable-next-line import/no-cycle
  window.setTimeout(() => import('./delayed.js'), 3000);
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
