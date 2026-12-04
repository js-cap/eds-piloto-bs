import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Columns block, styled on the BSDS tokens (the library has no columns component).
 * Variant from the block class:
 *   (none)  text and image side by side (gray "Aplicativo" section on the home page);
 *           the image column goes on top on narrow screens
 *   icones  centered columns with an icon, title and text (introduction of a product page);
 *           a paragraph holding only a BSDS icon name (icon-…) becomes a bsds-icon
 * Each cell is a column of default content; a paragraph of text links to the
 * app stores only shows as a row of store badges (icons/badge-*.png).
 */

const ICON_NAME = /^icon-[a-z0-9-]+$/;

/**
 * Replaces a paragraph holding only an icon name with a bsds-icon.
 * @param {Element} col the column
 * @returns {boolean} true when an icon was placed
 */
function decorateIcon(col) {
  const p = [...col.querySelectorAll(':scope > p')]
    .find((el) => !el.children.length && ICON_NAME.test(el.textContent.trim()));
  if (!p) return false;
  // BSDS adaptation (level 5): column icon as bsds-icon in the primary color, in a layout on tokens
  const icon = createBsds('bsds-icon', { icon: p.textContent.trim(), color: 'primary' });
  icon.setAttribute('aria-hidden', 'true');
  icon.className = 'columns-icon';
  p.replaceWith(icon);
  return true;
}

const STORE_BADGES = [
  { hosts: ['play.google.com'], src: 'badge-google-play.png', alt: 'Disponível no Google Play' },
  { hosts: ['apps.apple.com', 'itunes.apple.com'], src: 'badge-app-store.png', alt: 'Baixar na App Store' },
];

/**
 * Store badge for a link to an app store, if any.
 * @param {HTMLAnchorElement} a the link
 * @returns {object|undefined}
 */
function storeBadge(a) {
  try {
    const { hostname } = new URL(a.href);
    return STORE_BADGES.find((b) => b.hosts.includes(hostname));
  } catch (e) {
    return undefined;
  }
}

/**
 * Shows authored text links to the app stores as store badges (images do not
 * take links in Universal Editor authoring, so the author writes plain links).
 * A paragraph holding only store links becomes a row of badges.
 * @param {Element} col the column
 */
function decorateStoreBadges(col) {
  col.querySelectorAll(':scope > p').forEach((p) => {
    const links = [...p.querySelectorAll('a')];
    const text = p.textContent.replace(/\s+/g, '');
    if (!links.length || !links.every(storeBadge)
      || text !== links.map((a) => a.textContent.replace(/\s+/g, '')).join('')) return;
    const row = document.createElement('p');
    row.className = 'columns-badges';
    links.forEach((a) => {
      const badge = storeBadge(a);
      const link = document.createElement('a');
      link.href = a.href;
      link.target = '_blank';
      link.rel = 'noopener';
      const img = document.createElement('img');
      img.src = `${window.hlx.codeBasePath}/icons/${badge.src}`;
      img.alt = badge.alt;
      img.loading = 'lazy';
      img.height = 40;
      link.append(img);
      row.append(link);
    });
    p.replaceWith(row);
  });
}

export default async function decorate(block) {
  const cols = [...block.firstElementChild.children];
  block.classList.add(`columns-${cols.length}-cols`);
  const iconVariant = block.classList.contains('icones');

  let hasIcon = false;
  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        if (picWrapper && picWrapper.children.length === 1) {
          // picture is only content in column
          picWrapper.classList.add('columns-img-col');
        }
      }
      decorateStoreBadges(col);
      if (iconVariant && decorateIcon(col)) hasIcon = true;
    });
  });

  if (hasIcon) await loadBsds();
}
