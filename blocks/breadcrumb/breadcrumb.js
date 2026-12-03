import { getMetadata } from '../../scripts/aem.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * Breadcrumb block, built from the page path (no authored content).
 * Loaded by the header block on pages whose metadata sets breadcrumb=true.
 * Ancestor titles come from the query index; a missing one falls back to
 * the path segment.
 */

const HOME_LABEL = 'Início';

const prettify = (segment) => decodeURIComponent(segment)
  .replace(/[-_]+/g, ' ')
  .replace(/^./, (c) => c.toUpperCase());

/**
 * Page titles by path, from the site's query index.
 * @returns {Promise<Map<string, string>>}
 */
async function indexTitles() {
  try {
    const resp = await fetch(`${window.hlx.codeBasePath}/query-index.json`);
    if (!resp.ok) return new Map();
    const { data = [] } = await resp.json();
    return new Map(data.filter((e) => e.title).map((e) => [e.path, e.title]));
  } catch (e) {
    return new Map();
  }
}

export default async function decorate(block) {
  const segments = window.location.pathname.split('/').filter(Boolean);
  const titles = segments.length > 1 ? await indexTitles() : new Map();

  const crumbs = [{ label: HOME_LABEL, href: '/' }];
  segments.slice(0, -1).forEach((segment, i) => {
    const href = `/${segments.slice(0, i + 1).join('/')}`;
    crumbs.push({ label: titles.get(href) || prettify(segment), href });
  });
  if (segments.length) {
    const title = getMetadata('og:title') || document.title || prettify(segments.at(-1));
    crumbs.push({ label: title.split('|')[0].trim() });
  }

  // BSDS adaptation (level 1): bsds-breadcrumbs with background; the current page has no href
  const trail = createBsds('bsds-breadcrumbs', { displayBackground: true });
  trail.setAttribute('aria-label', 'Trilha de navegação');
  crumbs.forEach(({ label, href }) => {
    const crumb = createBsds('bsds-breadcrumb', href ? { href } : { active: true });
    crumb.textContent = label;
    trail.append(crumb);
  });
  block.replaceChildren(trail);

  await loadBsds();
  await trail.componentOnReady?.();
}
