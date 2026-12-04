import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Product selector block: a box with a title, a bsds-select of products and a
 * bsds-button that opens the simulation of the chosen product. Navigation
 * only: no state is kept in AEM; each product is a link to its simulation.
 * Rows: title (rich text), select label, placeholder, button label, then one
 * row per product holding a link (label and destination).
 */

const DEFAULTS = {
  placeholder: 'Escolha o produto desejado',
  button: 'Simular',
};

/**
 * True when a row holds only a link (a product item).
 * @param {Element} row the row
 * @returns {boolean}
 */
function isItem(row) {
  const a = row.querySelector('a');
  return !!a && row.textContent.trim() === a.textContent.trim();
}

export default async function decorate(block) {
  const rows = [...block.children];
  const items = rows.filter(isItem);
  const [titleRow, labelRow, placeholderRow, buttonRow] = rows.filter((r) => !isItem(r));
  const text = (row) => row?.textContent.trim() || '';

  const box = document.createElement('div');
  box.className = 'product-selector-box';

  const titleCell = titleRow?.firstElementChild;
  if (titleCell?.textContent.trim()) {
    const h2 = document.createElement('h2');
    h2.className = 'product-selector-title';
    const source = titleCell.querySelector('h1, h2, h3, h4, h5, h6, p') || titleCell;
    h2.append(...source.childNodes);
    moveInstrumentation(titleRow, h2);
    box.append(h2);
  }

  const form = document.createElement('div');
  form.className = 'product-selector-form';

  // BSDS adaptation (level 1): product list as bsds-select with label, placeholder and options
  const select = createBsds('bsds-select', {
    label: text(labelRow),
    placeholder: text(placeholderRow) || DEFAULTS.placeholder,
    interface: 'popover',
    name: 'produto',
  });
  items.forEach((row) => {
    const a = row.querySelector('a');
    const option = createBsds('bsds-select-option', { value: a.href });
    option.textContent = a.textContent.trim();
    moveInstrumentation(row, option);
    select.append(option);
  });

  // BSDS adaptation (level 1): bsds-button as a link to the chosen simulation,
  // disabled until a product is chosen
  const button = createBsds('bsds-button', {
    color: 'primary', fill: 'solid', disabled: true,
  });
  button.textContent = text(buttonRow) || DEFAULTS.button;
  select.addEventListener('bsdsChange', (e) => {
    const value = e.detail?.value;
    if (value) {
      button.href = value;
      button.disabled = false;
    } else {
      button.href = undefined;
      button.disabled = true;
    }
  });

  form.append(select, button);
  box.append(form);
  block.replaceChildren(box);

  await loadBsds();
  await Promise.all([select, button].map((el) => el.componentOnReady?.()));
}
