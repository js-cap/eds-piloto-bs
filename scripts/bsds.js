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

let loading;

/**
 * Loads the BSDS styles and registers its web components once.
 * Blocks that render bsds-* elements await this before decorating.
 * @returns {Promise<void>}
 */
export function loadBsds() {
  if (!loading) {
    loading = Promise.all([
      loadCSS(`${base()}/dist/bsds-lib-component/bsds-lib-component.css`),
      import(`${base()}/dist/bsds-lib-component/bsds-lib-component.esm.js`),
    ]).then(() => {});
  }
  return loading;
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
