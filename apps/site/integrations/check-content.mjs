// Fails the build on two mistakes the collection schemas can't see: impossible dates such as
// 2026-02-30 (YAML turns that into 2 March without complaint), and two files sharing a slug.
import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';

const DATE_LINE = /^(date|published|edited|started|finished):\s*['"]?(\d{4}-\d{2}-\d{2})/gm;
const frontmatter = (source) => source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';

export function badDates(source) {
  return [...frontmatter(source).matchAll(DATE_LINE)]
    .filter(([, , day]) => {
      const parsed = new Date(`${day}T00:00:00Z`);
      return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== day;
    })
    .map(([, field, day]) => `${field} ${day} doesn't exist`);
}

/** Slug from front matter if set, otherwise the file name. */
export const slugOf = (path, source) =>
  frontmatter(source).match(/^slug:\s*['"]?([^'"\s]+)/m)?.[1] ?? path.split(sep).join('/').replace(/\.md$/, '').toLowerCase();

async function check(dir) {
  const problems = [];
  const collections = (await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory());
  for (const { name } of collections) {
    const slugs = new Map();
    for (const file of await readdir(join(dir, name), { recursive: true })) {
      if (!file.endsWith('.md')) continue;
      const source = await readFile(join(dir, name, file), 'utf8');
      for (const bad of badDates(source)) problems.push(`${name}/${file}: ${bad}`);
      const slug = slugOf(file, source);
      if (slugs.has(slug)) problems.push(`${name}/${file}: slug "${slug}" is already used by ${slugs.get(slug)}`);
      slugs.set(slug, file);
    }
  }
  return problems;
}

export default function checkContent(dir) {
  return {
    name: 'check-content',
    hooks: {
      'astro:config:setup': async () => {
        const problems = await check(dir);
        if (problems.length) throw new Error(`Content problems:\n  ${problems.join('\n  ')}`);
      },
    },
  };
}
