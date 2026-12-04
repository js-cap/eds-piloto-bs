import { loadBsds, createBsds } from '../../scripts/bsds.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/*
 * Hero block: bsds-banner with an image per width and the authored text.
 * Rows: image (desktop), image (tablet), image (mobile) and the content
 * group: eyebrow (a paragraph before the heading), title and text, and the
 * button link in its own paragraph (strong = solid, em = outline).
 */

const WIDTHS = { desktop: 2000, tablet: 1200, mobile: 750 };

/**
 * Optimized delivery URL of an authored image at a given width.
 * @param {HTMLImageElement} img the image
 * @param {number} width the width
 * @returns {string|undefined}
 */
function imageUrl(img, width) {
  if (!img) return undefined;
  const url = new URL(img.getAttribute('src'), window.location.href);
  if (url.origin !== window.location.origin) return url.href;
  return `${url.pathname}?width=${width}&format=webply&optimize=medium`;
}

/**
 * Preloads the image the banner shows at the current width, so the LCP
 * image downloads while the component library loads.
 * @param {string} href the image URL
 */
function preloadImage(href) {
  if (!href || document.head.querySelector(`link[rel="preload"][href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = href;
  link.fetchPriority = 'high';
  document.head.append(link);
}

export default async function decorate(block) {
  const rows = [...block.children];
  const cell = (i) => rows[i]?.firstElementChild;
  const img = (i) => cell(i)?.querySelector('img');

  const [desktop, tablet, mobile] = [0, 1, 2].map(img);
  const sources = {
    imageSrcDesktop: imageUrl(desktop, WIDTHS.desktop),
    imageSrcTablet: imageUrl(tablet || desktop, WIDTHS.tablet),
    imageSrcMobile: imageUrl(mobile || tablet || desktop, WIDTHS.mobile),
  };
  // preload only for a hero in the first section (the LCP candidate);
  // a secondary hero further down the page loads with its section
  if (block.closest('.section') === document.querySelector('main .section')) {
    const width = window.innerWidth;
    // the component's breakpoints: mobile below 768px, tablet below 992px
    if (width < 768) preloadImage(sources.imageSrcMobile);
    else if (width < 992) preloadImage(sources.imageSrcTablet);
    else preloadImage(sources.imageSrcDesktop);
  }

  // BSDS adaptation (level 1): images per width and alt text as bsds-banner properties
  const banner = createBsds('bsds-banner', { ...sources, imageAlt: desktop?.alt || '' });

  // BSDS adaptation (level 3): authored content in a fixed bsds-grid inside the banner slot,
  // as in the component documentation (eyebrow, title, text, button)
  const grid = createBsds('bsds-grid', { fixed: true });
  const content = cell(3);
  if (content) {
    const els = [...content.children];
    const headingIndex = els.findIndex((el) => /^H[1-6]$/.test(el.tagName));
    // a paragraph before the heading is the eyebrow
    if (headingIndex > 0 && els[0].localName === 'p') {
      const span = document.createElement('span');
      span.className = 'hero-eyebrow';
      span.textContent = els[0].textContent.trim();
      els[0].replaceWith(span);
    }
    // a last paragraph holding only a link is the button
    const last = content.lastElementChild;
    const a = last?.localName === 'p' && last.children.length === 1
      && last.textContent.trim() === last.querySelector('a')?.textContent.trim()
      ? last.querySelector('a') : null;
    if (a && headingIndex >= 0) {
      // BSDS adaptation (level 1): button as bsds-button with href; style from the author's choice
      const outline = a.closest('em') || a.classList.contains('secondary');
      const button = createBsds('bsds-button', {
        href: a.href, color: 'primary', fill: outline ? 'outline' : 'solid',
      });
      if (a.target) button.target = a.target;
      button.textContent = a.textContent.trim();
      last.replaceWith(button);
    }
    moveInstrumentation(content, grid);
    grid.append(...content.childNodes);
  }

  banner.append(grid);
  block.replaceChildren(banner);

  await loadBsds();
  await banner.componentOnReady?.();
}
