/*
 * BSDS Lib Component (BS Design System) loader.
 * The BS CDN serves the ESM loader without CORS headers, so the library is
 * copied by tools/bsds/vendor-bsds.mjs to the orphan `vendor` branch of this
 * repository and served from it, with CORS set by the site's custom headers
 * (/vendor/** -> access-control-allow-origin).
 */
import { loadCSS } from './aem.js';

export const BSDS_VERSION = '1.8.0';

const VENDOR_ORIGIN = 'https://vendor--eds-piloto-bs--js-cap.aem.live';

const base = () => `${VENDOR_ORIGIN}/vendor/bsds/${BSDS_VERSION}`;

let styles;
let components;

/**
 * Loads the BSDS stylesheet once: tokens (--bsds-*), Bradesco Sans font faces
 * and the library's global rules. styles/styles.css falls back to the same
 * values, so this can load after LCP.
 * @returns {Promise<void>}
 */
export function loadBsdsStyles() {
  if (!styles) styles = loadCSS(`${base()}/dist/bsds-lib-component/bsds-lib-component.css`);
  return styles;
}

/**
 * Loads the BSDS styles and registers its web components once.
 * Blocks that render bsds-* elements await this before decorating.
 * @returns {Promise<void>}
 */
export function loadBsds() {
  if (!components) {
    components = Promise.all([
      loadBsdsStyles(),
      import(`${base()}/dist/bsds-lib-component/bsds-lib-component.esm.js`),
    ]).then(() => {});
  }
  return components;
}

/**
 * Creates a BSDS element with properties (not attributes) set,
 * for components that take arrays or objects.
 * @param {string} tag the bsds-* tag name
 * @param {object} props properties to assign
 * @returns {HTMLElement}
 */
export function createBsds(tag, props = {}) {
  const el = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => { el[k] = v; });
  return el;
}
