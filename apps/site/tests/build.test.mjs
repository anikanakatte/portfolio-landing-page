// Builds the site from sample content and checks what gets published.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const site = fileURLToPath(new URL('..', import.meta.url));
const run = promisify(execFile);
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
for (const k of ['NETLIFY', 'RESEND_API_KEY', 'CONTACT_TO_EMAIL', 'CONTACT_FROM_EMAIL']) delete env[k];

/** Copy the fixtures, let `edit` change them, build, and return a page reader. */
async function build(name, edit = async () => {}) {
  const dir = `.test/${name}`;
  await rm(join(site, dir), { recursive: true, force: true });
  await cp(join(site, 'tests/fixtures/content'), join(site, dir), { recursive: true });
  const files = {
    write: (p, text) => writeFile(join(site, dir, p), text),
    empty: async (p) => { await rm(join(site, dir, p), { recursive: true }); await mkdir(join(site, dir, p)); },
  };
  await edit(files);
  const rebuild = () => run('node_modules/.bin/astro', ['build'], { cwd: site, env: { ...env, CONTENT_FIXTURES: `./${dir}` } });
  await rebuild();
  const dist = join(site, dir, 'dist');
  return {
    rebuild,
    page: (p) => readFile(join(dist, p), 'utf8'),
    files: async () => (await readdir(dist, { recursive: true })).filter((f) => /\.(html|xml)$/.test(f)),
  };
}
const main = (html) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const nav = (html) => html.slice(html.indexOf('<nav aria-label="Main"'), html.indexOf('</nav>'));
const order = (html, names) => {
  const at = names.map((n) => html.indexOf(n));
  assert.ok(at.every((i) => i >= 0), `missing one of ${names}`);
  assert.deepEqual(at, [...at].sort((a, b) => a - b), `wrong order: ${names}`);
};
const alpha = (extra) => `---\ntitle: "[Fixture] Alpha"\nauthor: Test Author\n${extra}\n---\n`;
after(() => rm(join(site, '.test'), { recursive: true, force: true }));

// One at a time: Astro keeps its image list in a shared .astro folder.
describe('fixture builds', () => {
  test('publishes posts, books and Now consistently', async () => {
    const b = await build('main');
    const files = await b.files();
    const all = (await Promise.all(files.map((f) => b.page(f)))).join('\n');
    assert.doesNotMatch(all, /SECRET/);
    assert.ok(!files.some((f) => /draft|future|hidden/.test(f)));

    const home = await b.page('index.html');
    const blog = await b.page('blog/index.html');
    order(main(blog), ['The newest note', 'A short note', 'A sample article', 'An older note']);
    order(main(home), ['The newest note', 'A short note', 'A sample article']);
    assert.doesNotMatch(home, /An older note/); // homepage limit of three
    assert.match(nav(home), /\/blog\/.*\/bookshelf\//s);
    assert.doesNotMatch(nav(home), /\/now\//); // Now is only in the footer, always last
    const footer = home.slice(home.indexOf('<nav aria-label="Footer"'));
    order(footer.slice(0, footer.indexOf('</nav>')), ['/work/', '/blog/', '/bookshelf/', '/contact/', '/rss.xml', '/now/']);

    const rss = await b.page('rss.xml');
    order(rss, ['The newest note', 'A short note', 'A sample article', 'An older note']);
    assert.match(rss, /<link>https:\/\/www\.anirudh\.dev\/blog\/sample-note\/<\/link>/);

    const post = await b.page('blog/sample-article/index.html');
    assert.match(post, /Previous: <a[^>]*href="\/blog\/older-note\/"/);
    assert.match(post, /Next: <a[^>]*href="\/blog\/sample-note\/"/);
    assert.match(post, /Last edited/);
    assert.match(post, /id="contents-title"/);
    assert.match(post, /class="anchor" href="#first-section"/);
    assert.match(post, /rel="canonical" href="https:\/\/www\.anirudh\.dev\/blog\/sample-article\/"/);
    assert.equal(post.match(/<h1/g).length, 1);

    const shelf = await b.page('bookshelf/index.html');
    order(main(shelf), ['Currently reading', 'Beta', 'Gamma', 'Recently finished', 'Delta', 'Favourites', 'A placeholder reason', 'Reading list', 'Alpha']);
    assert.match(shelf, /href="\/bookshelf\/delta\/"/);
    assert.doesNotMatch(shelf, /href="\/bookshelf\/(alpha|beta|gamma)\//);
    const now = await b.page('now/index.html');
    order(main(now), ['15 April 2026', 'Beta', 'Gamma']);
    assert.match(main(home), /Newer update/);
    assert.match(main(home), /Reading <strong[^>]*>\[Fixture\] Beta/);
    assert.doesNotMatch(main(home), /Gamma/);

    const sitemap = await b.page('sitemap-0.xml');
    for (const p of ['blog/sample-article/', 'bookshelf/delta/', 'now/', 'contact/', 'work/large-data-tables/']) assert.ok(sitemap.includes(p), p);

    await b.rebuild(); // the displayed date comes from the entry, not the build
    assert.equal(main(await b.page('now/index.html')), main(now));
  });

  test('a planned book moves to reading on every page', async () => {
    const b = await build('reading', (f) => f.write('books/alpha.md', alpha('status: reading\nstarted: 2026-06-10')));
    assert.match(main(await b.page('index.html')), /Reading <strong[^>]*>\[Fixture\] Alpha/);
    order(main(await b.page('now/index.html')), ['Alpha', 'Beta', 'Gamma']);
    const shelf = main(await b.page('bookshelf/index.html'));
    order(shelf, ['Currently reading', 'Alpha', 'Beta']);
    assert.doesNotMatch(shelf, /Reading list/); // empty groups are hidden
  });

  test('then to finished, and leaves the current lists', async () => {
    const b = await build('finished', (f) => f.write('books/alpha.md', alpha('status: finished\nstarted: 2026-06-10\nfinished: 2026-06-20')));
    assert.match(main(await b.page('index.html')), /Reading <strong[^>]*>\[Fixture\] Beta/);
    assert.doesNotMatch(main(await b.page('now/index.html')), /Alpha/);
    order(main(await b.page('bookshelf/index.html')), ['Recently finished', 'Alpha', '20 June 2026', 'Delta']);
  });

  test('empty collections are unlisted, reachable and not indexed', async () => {
    const b = await build('empty', async (f) => { await f.empty('blog'); await f.empty('books'); await f.empty('now'); });
    const home = await b.page('index.html');
    assert.doesNotMatch(home, /href="\/(blog|bookshelf)\/|rss\.xml|id="currently"/);
    for (const p of ['blog', 'bookshelf', 'now']) {
      const html = await b.page(`${p}/index.html`);
      assert.match(html, /<meta name="robots" content="noindex"/);
      assert.match(main(html), /href="\/"/);
    }
    assert.doesNotMatch(await b.page('sitemap-0.xml'), /blog|bookshelf|now/);
  });

  test('duplicate slugs, impossible dates and broken references fail the build', async () => {
    const post = (extra) => `---\ntitle: T\nsummary: S\nformat: note\npublished: 2026-01-01\n${extra}---\n\n`;
    const fails = async (name, edit, pattern) =>
      assert.rejects(build(name, edit), (e) => { assert.match(e.stdout + e.stderr, pattern); return true; });
    await fails('dup', (f) => f.write('blog/other.md', post('slug: sample-note\n')), /slug "sample-note" is already used/);
    await fails('date', (f) => f.write('blog/other.md', post('edited: 2026-02-30\n')), /2026-02-30 doesn't exist/);
    await fails('ref', (f) => f.write('blog/other.md', `${post('')}[x](/work/#missing)\n`), /no matching id/);
  });
});
