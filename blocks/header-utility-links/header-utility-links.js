import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadBsds, createBsds, socialIcon } from '../../scripts/bsds.js';

/*
 * Header utility links: links of the top utilities bar, authored on the /nav
 * page; links to social networks are recognized by their domain and shown as
 * the network icon. Each item: label and link.
 * The decorated markup is read by the header block (blocks/header/header.js):
 *   ul.header-utility-links-list > li > a[data-social]
 * and is the authors' preview on the /nav page.
 */
export default async function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'header-utility-links-list';
  [...block.children].forEach((row) => {
    const a = row.querySelector('a');
    if (!a) return;
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    const link = document.createElement('a');
    link.href = a.href;
    if (a.target) link.target = a.target;
    const label = a.textContent.trim();
    const icon = socialIcon(a);
    if (icon) {
      link.dataset.social = icon;
      link.setAttribute('aria-label', label);
      // BSDS adaptation (level 1): social network as bsds-icon
      const i = createBsds('bsds-icon', { icon });
      i.setAttribute('aria-hidden', 'true');
      link.append(i);
    } else {
      link.textContent = label;
    }
    li.append(link);
    ul.append(li);
  });
  block.replaceChildren(ul);
  if (block.querySelector('bsds-icon')) await loadBsds();
}
