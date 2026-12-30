// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import checkContent from './integrations/check-content.mjs';
import checkLinks from './integrations/check-links.mjs';
import cspHeaders from './integrations/csp-headers.mjs';

// Sample content for tests (see tests/). It must never reach a deploy.
const fixtures = process.env.CONTENT_FIXTURES;
if (fixtures && process.env.NETLIFY) throw new Error('CONTENT_FIXTURES must not be set on Netlify.');
const outDir = fixtures ? `${fixtures}/dist` : './dist';

// Pages decide for themselves whether to be indexed; the sitemap follows their robots tag.
const isIndexed = (/** @type {string} */ page) => {
  const file = new URL(`${outDir}${new URL(page).pathname}index.html`, import.meta.url);
  return !readFileSync(file, 'utf8').includes('<meta name="robots" content="noindex"');
};

export default defineConfig({
  site: 'https://www.anirudh.dev',
  output: 'static',
  outDir,
  ...(fixtures && { cacheDir: `${fixtures}/cache` }),
  integrations: [checkContent(fixtures ?? 'src/content'), sitemap({ filter: isIndexed }), cspHeaders(), checkLinks()],
  prefetch: false,
  build: { inlineStylesheets: 'auto' },
  markdown: { shikiConfig: { theme: 'github-dark-high-contrast' } },
  vite: {
    // Keep scripts as external files so the CSP can stay at script-src 'self'.
    build: { assetsInlineLimit: 0 },
  },
});
