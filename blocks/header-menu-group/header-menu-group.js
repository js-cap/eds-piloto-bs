import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Header menu group: one group of the header menu, authored in a "Menu do
 * cabeçalho" section of the /nav page. Rows: title, title link (optional) and
 * icon, then one item per link (label and destination).
 * The decorated markup is read by the header block (blocks/header/header.js):
 *   p.header-menu-group-title[data-icon] > (bsds-icon) a|span
 *   ul.header-menu-group-links > li > a
 * and is the authors' preview on the /nav page.
 */
export default async function decorate(block) {
  const [titleRow, linkRow, iconRow, ...items] = [...block.children];
  const text = (row) => row?.textContent.trim() || '';

  const title = document.createElement('p');
  title.className = 'header-menu-group-title';
  const icon = text(iconRow);
  if (icon) {
    title.dataset.icon = icon;
    // BSDS adaptation (level 1): group icon as bsds-icon in the primary color
    const i = createBsds('bsds-icon', { icon, color: 'primary' });
    i.setAttribute('aria-hidden', 'true');
    title.append(i);
  }
  const href = linkRow?.querySelector('a')?.href;
  const label = document.createElement(href ? 'a' : 'span');
  if (href) label.href = href;
  label.textContent = text(titleRow);
  title.append(label);

  const ul = document.createElement('ul');
  ul.className = 'header-menu-group-links';
  items.forEach((row) => {
    const a = row.querySelector('a');
    if (!a) return;
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    const link = document.createElement('a');
    link.href = a.href;
    if (a.target) link.target = a.target;
    link.textContent = a.textContent.trim();
    li.append(link);
    ul.append(li);
  });

  block.replaceChildren(title, ul);
  if (icon) await loadBsds();
}
