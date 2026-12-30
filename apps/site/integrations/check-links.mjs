// Fails the build when an internal link, asset or #fragment has no target, or an id is repeated.
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Served by a Netlify Function, so it isn't in the build output.
const FUNCTION_ROUTES = new Set(['/api/contact']);
const ORIGIN = 'https://site.invalid';

/** pages: Map of path ("/work/") -> HTML. fileExists: (path) => boolean, for non-page files. */
export function findBrokenLinks(pages, fileExists) {
  const problems = [];
  const ids = new Map();
  for (const [path, html] of pages) {
    const found = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    ids.set(path, new Set(found));
    for (const id of new Set(found.filter((id, i) => found.indexOf(id) !== i))) {
      problems.push(`${path}: id "${id}" is used more than once`);
    }
  }
  for (const [path, html] of pages) {
    for (const [, raw] of html.matchAll(/\s(?:href|src|action)="([^"]+)"/g)) {
      const url = new URL(raw.replaceAll('&amp;', '&'), ORIGIN + path);
      if (url.origin !== ORIGIN || FUNCTION_ROUTES.has(url.pathname)) continue;
      const target = decodeURIComponent(url.pathname);
      if (!pages.has(target)) {
        if (!fileExists(target)) problems.push(`${path}: ${raw} doesn't exist`);
      } else if (url.hash && !ids.get(target).has(decodeURIComponent(url.hash.slice(1)))) {
        problems.push(`${path}: ${raw} has no matching id`);
      }
    }
  }
  return problems;
}

export default function checkLinks() {
  return {
    name: 'check-links',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const pages = new Map();
        for (const f of await readdir(root, { recursive: true })) {
          if (!f.endsWith('.html')) continue;
          pages.set(`/${f}`.replace(/index\.html$/, ''), await readFile(join(root, f), 'utf8'));
        }
        const isFile = (p) => !p.endsWith('/') && existsSync(join(root, p));
        const problems = findBrokenLinks(pages, isFile);
        if (problems.length) throw new Error(`Broken internal links:\n  ${problems.join('\n  ')}`);
        logger.info(`internal links OK across ${pages.size} pages`);
      },
    },
  };
}
