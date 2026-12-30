import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Test builds set CONTENT_FIXTURES to read sample posts, books and Now entries from another folder.
// astro.config.mjs refuses to do this on Netlify and sends the output to a separate directory.
const dated = process.env.CONTENT_FIXTURES ?? 'src/content';
const markdown = (base: string) => glob({ base, pattern: '**/[^_]*.md' });

// Dates are plain calendar days, kept as YYYY-MM-DD strings so time zones can't shift them.
// integrations/check-content.mjs rejects impossible days (YAML would silently roll 30 Feb over).
const day = z
  .union([z.date(), z.string()])
  .transform((v) => (v instanceof Date ? v.toISOString().replace('T00:00:00.000Z', '') : v))
  .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use a date like 2026-12-29, without a time');

// Employment history for the "date due" slip.
const experience = defineCollection({
  loader: file('src/content/experience.yaml'),
  schema: z.object({
    role: z.string(),
    org: z.string(),
    start: z.string(), // "2023" or "Mar 2023"
    end: z.string().default('Now'),
    highlight: z.string().optional(), // homepage line; defaults to the first bullet
    bullets: z.array(z.string()).min(1).max(8),
  }),
});

// Case studies: /work/<file name>/
const work = defineCollection({
  loader: markdown('src/content/work'),
  schema: z.object({
    title: z.string(),
    summary: z.string(), // homepage and work index
    description: z.string(), // search results and link previews
    linkText: z.string(),
    callNo: z.string(),
    credit: z.string(),
    stack: z.array(z.string()).min(1),
    order: z.number(),
  }),
});

// Personal projects. The file name is the entry's #id on /work/.
const projects = defineCollection({
  loader: markdown('src/content/projects'),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    status: z.string(),
    callNo: z.string(),
    order: z.number(),
    homepage: z.boolean().default(false),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
  }),
});

const blog = defineCollection({
  loader: markdown(`${dated}/blog`),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        summary: z.string(),
        format: z.enum(['article', 'note']),
        published: day,
        edited: day.optional(),
        tags: z.array(z.string()).default([]),
        image: image().optional(), // link preview image
        draft: z.boolean().default(false),
      })
      .refine((p) => !p.edited || p.edited >= p.published, {
        message: '`edited` is before `published`',
        path: ['edited'],
      }),
});

const books = defineCollection({
  loader: markdown(`${dated}/books`),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        author: z.string(),
        status: z.enum(['planned', 'reading', 'finished']),
        started: day.optional(),
        finished: day.optional(),
        cover: image().optional(),
        category: z.enum(['fiction', 'nonfiction', 'technical']).optional(),
        favourite: z.boolean().default(false),
        favouriteReason: z.string().optional(),
        rating: z.number().int().min(1).max(5).optional(),
        note: z.string().optional(),
        order: z.number().default(999), // reading list position
        draft: z.boolean().default(false),
      })
      .refine((b) => !b.finished || b.status === 'finished', {
        message: '`finished` is set but `status` is not finished',
        path: ['finished'],
      })
      .refine((b) => !b.started || !b.finished || b.finished >= b.started, {
        message: '`finished` is before `started`',
        path: ['finished'],
      }),
});

const now = defineCollection({
  loader: markdown(`${dated}/now`),
  schema: z.object({
    date: day,
    summary: z.string(), // one sentence, shown on the homepage
    draft: z.boolean().default(false),
  }),
});

export const collections = { experience, work, projects, blog, books, now };
