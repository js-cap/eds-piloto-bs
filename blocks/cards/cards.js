import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Cards block. Variant from the block class:
 *   (none)    bsds-card with image on top, title, text and a link
 *   produto   bsds-card with icon, title, text and a bsds-button
 *   mosaico   bsds-image-card (image background, whole card is the link);
 *             five cards form an irregular grid; mosaico-linha keeps equal columns
 *   logotipo  bsds-card with a logo on top, title, text and a link
 * Each item (one per row) has cells: image, icon, title and text, link.
 */

const VARIANTS = ['produto', 'mosaico', 'logotipo'];

/**
 * Reads one authored card from its row.
 * @param {Element} row the item row
 * @returns {object}
 */
function readItem(row) {
  const cells = [...row.children];
  const isIcon = (c) => /^icon-[a-z0-9-]+$/.test(c.textContent.trim());
  const isLink = (c) => c.querySelector('a') && c.textContent.trim() === c.querySelector('a').textContent.trim();
  // model order: image, icon, title and text, link (empty fields keep their cell)
  const [imageCell, iconCell, textCell, linkCell] = cells.length >= 4 ? cells : [
    cells.find((c) => c.querySelector('picture')),
    cells.find(isIcon),
    cells.find((c) => !c.querySelector('picture') && !isIcon(c) && !isLink(c) && c.textContent.trim()),
    cells.find(isLink),
  ];
  return {
    img: imageCell?.querySelector('img'),
    icon: iconCell?.textContent.trim() || undefined,
    text: textCell,
    a: linkCell?.querySelector('a'),
  };
}

/**
 * Authored text with a bold first paragraph as the card title (h3).
 * @param {Element} cell the text cell
 * @returns {Node[]}
 */
function cardText(cell) {
  if (!cell) return [];
  const first = cell.firstElementChild;
  if (first?.localName === 'p' && first.children.length === 1
    && first.firstElementChild.localName === 'strong'
    && first.textContent.trim() === first.firstElementChild.textContent.trim()) {
    const h3 = document.createElement('h3');
    h3.textContent = first.textContent.trim();
    first.replaceWith(h3);
  }
  return [...cell.childNodes];
}

function picture(img, width) {
  const pic = createOptimizedPicture(img.src, img.alt, false, [{ width: String(width) }]);
  moveInstrumentation(img, pic.querySelector('img'));
  return pic;
}

/** Link with a chevron, for the image and logo variants. */
function cardLink(a) {
  // BSDS adaptation (level 1): link as bsds-link (size from the component)
  const link = createBsds('bsds-link', { href: a.href });
  if (a.target) link.target = a.target;
  link.textContent = a.textContent.trim();
  const icon = createBsds('bsds-icon', { icon: 'icon-seta-direita' });
  icon.setAttribute('aria-hidden', 'true');
  // BSDS adaptation (level 3): chevron as a bsds-icon composed inside the link
  link.append(icon);
  return link;
}

function buildCard(item, variant) {
  const {
    img, icon, text, a,
  } = item;

  if (variant === 'mosaico') {
    // BSDS adaptation (level 1): bsds-image-card with image and href; title and text in its slot
    const image = img && `${new URL(img.src, window.location.href).pathname}?width=750&format=webply&optimize=medium`;
    const card = createBsds('bsds-image-card', image ? { image } : {});
    if (a) card.href = a.href;
    card.append(...cardText(text));
    return card;
  }

  const card = createBsds('bsds-card');
  const content = createBsds('bsds-card-content');
  if (variant === 'produto') {
    if (icon) {
      // BSDS adaptation (level 1): product icon as bsds-icon in the primary color
      const i = createBsds('bsds-icon', { icon, color: 'primary' });
      i.setAttribute('aria-hidden', 'true');
      content.append(i);
    }
    content.append(...cardText(text));
    if (a) {
      // BSDS adaptation (level 1): call to action as bsds-button, solid or outline as authored
      const outline = a.classList.contains('secondary') || a.closest('em');
      const button = createBsds('bsds-button', {
        href: a.href, color: 'primary', fill: outline ? 'outline' : 'solid',
      });
      button.textContent = a.textContent.trim();
      content.append(button);
    }
  } else {
    if (img) {
      // BSDS adaptation (level 3): image (or logo) placed before the content,
      // as in the component documentation
      const media = document.createElement('div');
      media.className = 'cards-card-image';
      media.append(picture(img, variant === 'logotipo' ? 500 : 750));
      card.append(media);
    }
    content.append(...cardText(text));
    if (a) content.append(cardLink(a));
  }
  card.append(content);
  return card;
}

export default async function decorate(block) {
  // the Universal Editor renders the option value as one class (mosaico-linha)
  if (block.classList.contains('mosaico-linha')) block.classList.add('mosaico', 'linha');
  const variant = VARIANTS.find((v) => block.classList.contains(v)) || 'padrao';
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    li.append(buildCard(readItem(row), variant));
    ul.append(li);
  });
  ul.dataset.count = ul.children.length;
  block.replaceChildren(ul);

  await loadBsds();
  await Promise.all([...block.querySelectorAll('bsds-card, bsds-image-card')]
    .map((el) => el.componentOnReady?.()));
}
