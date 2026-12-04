import { createOptimizedPicture } from '../../scripts/aem.js';
import { loadBsds, createBsds } from '../../scripts/bsds.js';

/*
 * News list block: the latest pages of a folder, read from the folder's own
 * query index (<folder>/query-index.json, defined in helix-query.yaml; the
 * site index /query-index.json is the fallback), as bsds-card items with
 * image, categories, date, title, summary and a link.
 * Rows: source folder (link or path) and number of items.
 * Index properties used: path, title, description, image, category,
 * date (publication-date, the news date), published (published-time)
 * and lastModified.
 */

const DEFAULT_COUNT = 3;
const LINK_LABEL = 'Abrir notícia';

/**
 * Folder path from the authored cell (a link or a plain path).
 * @param {Element} cell the cell
 * @returns {string} the path without a trailing slash
 */
function folderPath(cell) {
  const a = cell?.querySelector('a');
  let path = a ? new URL(a.href, window.location.href).pathname : cell?.textContent.trim() || '';
  path = path.replace(/\.html$/, '').replace(/\/+$/, '');
  return path && !path.startsWith('/') ? `/${path}` : path;
}

/**
 * Rows of a query index.
 * @param {string} path the index path
 * @returns {Promise<object[]|null>} null when the index does not exist
 */
async function fetchIndex(path) {
  try {
    const resp = await fetch(`${window.hlx.codeBasePath}${path}`);
    if (!resp.ok) return null;
    const { data = [] } = await resp.json();
    return data;
  } catch (e) {
    return null;
  }
}

/** A date-only value (YYYY-MM-DD): the calendar day, with no time zone shift. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Sort time of an entry: the news date, else the publication time, else the
 * last modification.
 * @param {object} e the index entry
 * @returns {number}
 */
function entryTime(e) {
  const date = (e.date || '').trim();
  const day = date.match(DATE_ONLY);
  if (day) return Date.UTC(day[1], day[2] - 1, day[3], 12);
  return Date.parse(date) || Date.parse(e.published) || Number(e.lastModified) * 1000 || 0;
}

/**
 * Pages under a folder, newest first.
 * @param {string} folder the folder path
 * @param {number} count how many
 * @returns {Promise<object[]>}
 */
async function latest(folder, count) {
  const data = (await fetchIndex(`${folder}/query-index.json`))
    ?? (await fetchIndex('/query-index.json'))
    ?? [];
  return data
    .filter((e) => e.path?.startsWith(`${folder}/`) && e.title && !/noindex/i.test(e.robots || ''))
    .map((e) => ({ ...e, time: entryTime(e) }))
    .sort((a, b) => b.time - a.time)
    .slice(0, count);
}

function formatDate(time) {
  if (!time) return '';
  return new Date(time).toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo',
  });
}

/**
 * Image path from the index (og:image is an absolute URL).
 * @param {string} image the indexed image
 * @returns {string|undefined}
 */
function imagePath(image) {
  if (!image || image.includes('default-meta-image')) return undefined;
  try {
    return new URL(image, window.location.href).pathname;
  } catch (e) {
    return undefined;
  }
}

function buildCard(entry) {
  const card = createBsds('bsds-card');
  const src = imagePath(entry.image);
  if (src) {
    // BSDS adaptation (level 3): image placed before the content, as in the component documentation
    const media = document.createElement('div');
    media.className = 'news-list-image';
    media.append(createOptimizedPicture(src, '', false, [{ width: '750' }]));
    card.append(media);
  }

  const content = createBsds('bsds-card-content');
  const meta = document.createElement('p');
  meta.className = 'news-list-meta';
  const categories = (entry.category || '').split(',').map((c) => c.trim()).filter(Boolean);
  if (categories.length) {
    const span = document.createElement('span');
    span.className = 'news-list-categories';
    span.textContent = categories.join(' · ');
    meta.append(span);
  }
  if (entry.time) {
    const date = document.createElement('time');
    date.dateTime = new Date(entry.time).toISOString().slice(0, 10);
    date.textContent = formatDate(entry.time);
    meta.append(date);
  }
  if (meta.childNodes.length) content.append(meta);

  const h3 = document.createElement('h3');
  h3.textContent = entry.title.split('|')[0].trim();
  content.append(h3);
  if (entry.description) {
    const p = document.createElement('p');
    p.textContent = entry.description;
    content.append(p);
  }

  // BSDS adaptation (level 1): link as bsds-link; level 3: chevron as a bsds-icon inside it
  const link = createBsds('bsds-link', { href: entry.path });
  link.textContent = LINK_LABEL;
  link.setAttribute('aria-label', `${LINK_LABEL}: ${h3.textContent}`);
  const icon = createBsds('bsds-icon', { icon: 'icon-seta-direita' });
  icon.setAttribute('aria-hidden', 'true');
  link.append(icon);
  content.append(link);

  card.append(content);
  return card;
}

export default async function decorate(block) {
  const [folderRow, countRow] = [...block.children];
  const folder = folderPath(folderRow?.firstElementChild);
  const count = parseInt(countRow?.textContent.trim(), 10) || DEFAULT_COUNT;

  const entries = folder ? await latest(folder, count) : [];
  const ul = document.createElement('ul');
  entries.forEach((entry) => {
    const li = document.createElement('li');
    li.append(buildCard(entry));
    ul.append(li);
  });
  block.replaceChildren(ul);
  if (!entries.length) {
    block.classList.add('news-list-empty');
    return;
  }

  await loadBsds();
  await Promise.all([...block.querySelectorAll('bsds-card')].map((el) => el.componentOnReady?.()));
}
