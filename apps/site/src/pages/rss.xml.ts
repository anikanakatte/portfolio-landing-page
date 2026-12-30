import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/content';
import { SITE } from '../lib/site';

export async function GET(context: APIContext) {
  return rss({
    title: `${SITE.name}: Writing`,
    description: 'Articles and short notes by Anirudh Kanakatte.',
    site: context.site ?? SITE.url,
    items: (await getPosts()).map(({ id, data }) => ({
      title: data.title,
      description: data.summary,
      pubDate: new Date(`${data.published}T00:00:00+05:30`),
      link: `/blog/${id}/`,
      categories: data.tags,
    })),
    customData: '<language>en</language>',
  });
}
