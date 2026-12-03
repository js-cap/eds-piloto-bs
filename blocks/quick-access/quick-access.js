import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Quick access block: bsds-quick-access with one bsds-quick-access-item per
 * row. Each row has a link (label and destination) and an optional icon name.
 */
export default async function decorate(block) {
  // BSDS adaptation (level 1): items as bsds-quick-access-item children with href;
  // the component builds the bar and its narrow-screen accordion from them
  const bar = createBsds('bsds-quick-access');
  [...block.children].forEach((row) => {
    const a = row.querySelector('a');
    if (!a) return;
    const iconName = [...row.children]
      .map((c) => c.textContent.trim())
      .find((t) => /^icon-[a-z0-9-]+$/.test(t));
    const item = createBsds('bsds-quick-access-item');
    item.setAttribute('href', a.href);
    if (a.target) item.setAttribute('target', a.target);
    moveInstrumentation(row, item);
    if (iconName) {
      const icon = createBsds('bsds-icon', { icon: iconName });
      icon.slot = 'start';
      icon.setAttribute('aria-hidden', 'true');
      item.append(icon);
    }
    item.append(a.textContent.trim());
    bar.append(item);
  });
  block.replaceChildren(bar);

  await loadBsds();
  await bar.componentOnReady?.();
}
