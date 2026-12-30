import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badDates } from '../integrations/check-content.mjs';
import { findBrokenLinks } from '../integrations/check-links.mjs';
import { formatDay, isLive, newestFirst, readingMinutes, today } from '../src/lib/publish.ts';

test('the publishing day follows India time, not UTC', () => {
  assert.equal(today(new Date('2026-12-29T18:29:00Z')), '2026-12-29');
  assert.equal(today(new Date('2026-12-29T18:30:00Z')), '2026-12-30');
});

test('drafts and future dates are not live', () => {
  assert.equal(isLive(false, '2026-01-02', '2026-01-02'), true);
  assert.equal(isLive(false, '2026-01-03', '2026-01-02'), false);
  assert.equal(isLive(true, '2026-01-01', '2026-01-02'), false);
  assert.equal(isLive(false), true);
});

test('newest first, undated last, ties by id', () => {
  const list = [{ id: 'c' }, { id: 'b', d: '2026-01-01' }, { id: 'a', d: '2026-01-01' }, { id: 'd', d: '2026-02-01' }];
  assert.deepEqual(list.sort(newestFirst((x) => x.d)).map((x) => x.id), ['d', 'a', 'b', 'c']);
});

test('formatting', () => {
  assert.equal(formatDay('2026-12-29'), '29 December 2026');
  assert.equal(readingMinutes(''), 1);
  assert.equal(readingMinutes('word '.repeat(660)), 3);
});

test('impossible dates are caught in front matter only', () => {
  assert.deepEqual(badDates('---\npublished: 2026-02-30\nedited: 2026-03-01\n---\n'), ["published 2026-02-30 doesn't exist"]);
  assert.deepEqual(badDates('---\ndate: 2028-02-29\n---\ndate: 2026-02-30'), []);
});

test('link checker finds missing pages, missing fragments and duplicate ids', () => {
  const pages = new Map([
    ['/', '<a href="#gone"></a><a href="/x/"></a><a href="/work/#here"></a><form action="/api/contact"></form><a href="/resume.pdf"></a><a href="https://example.com/#a"></a>'],
    ['/work/', '<p id="here"></p><p id="twice"></p><p id="twice"></p><img src="/a.png">'],
  ]);
  assert.deepEqual(findBrokenLinks(pages, () => false), [
    '/work/: id "twice" is used more than once',
    '/: #gone has no matching id',
    '/: /x/ doesn\'t exist',
    "/: /resume.pdf doesn't exist",
    "/work/: /a.png doesn't exist",
  ]);
});
