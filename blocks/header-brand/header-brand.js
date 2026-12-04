/*
 * Header brand: the logo link of the header, authored on the /nav page.
 * Rows: logo image (optional; the site's default logo without it), brand
 * name (the logo's alternative text) and link.
 * The decorated markup is read by the header block (blocks/header/header.js):
 *   a.header-brand-link > img
 * and is the authors' preview on the /nav page.
 */

export const DEFAULT_LOGO = '/icons/logo-bradesco-seguros.svg';

export default function decorate(block) {
  const [imageRow, titleRow, linkRow] = [...block.children];
  const img = imageRow?.querySelector('img');
  const a = document.createElement('a');
  a.className = 'header-brand-link';
  a.href = linkRow?.querySelector('a')?.href || '/';
  const logo = document.createElement('img');
  logo.src = img?.src || `${window.hlx.codeBasePath}${DEFAULT_LOGO}`;
  logo.alt = titleRow?.textContent.trim() || img?.alt || 'Bradesco Seguros';
  logo.width = 220;
  logo.height = 60;
  a.append(logo);
  block.replaceChildren(a);
}
