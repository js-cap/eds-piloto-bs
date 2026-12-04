import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Header tools: links to external applications (search, login) shown in the
 * header actions, authored on the /nav page. Each item: label and link (one
 * cell) and icon. The decorated markup is read by the header block:
 *   ul.header-tools-list > li > a[data-icon]
 * and is the authors' preview on the /nav page.
 */
export default async function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'header-tools-list';
  [...block.children].forEach((row) => {
    const [linkCell, iconCell] = [...row.children];
    const a = linkCell?.querySelector('a');
    if (!a) return;
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    const link = document.createElement('a');
    link.href = a.href;
    if (a.target) link.target = a.target;
    const icon = iconCell?.textContent.trim();
    if (icon) {
      link.dataset.icon = icon;
      // BSDS adaptation (level 1): tool icon as bsds-icon
      const i = createBsds('bsds-icon', { icon });
      i.setAttribute('aria-hidden', 'true');
      link.append(i);
    }
    const label = document.createElement('span');
    label.textContent = a.textContent.trim();
    link.append(label);
    li.append(link);
    ul.append(li);
  });
  block.replaceChildren(ul);
  if (block.querySelector('bsds-icon')) await loadBsds();
}
