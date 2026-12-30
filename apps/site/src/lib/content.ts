// Shared queries. Pages and components read collections only through these helpers.
import { getCollection, type CollectionEntry } from 'astro:content';
import { isLive, newestFirst } from './publish';

export type Post = CollectionEntry<'blog'>;
export type Book = CollectionEntry<'books'>;

// `pnpm dev` shows drafts and future entries so they can be previewed. Builds never do.
const DEV = import.meta.env.DEV;
const live = (draft: boolean, date?: string) => DEV || isLive(draft, date);

/** Run a query once per build. Dev re-runs it so edits show up. */
function once<T>(query: () => Promise<T>): () => Promise<T> {
  let result: Promise<T> | undefined;
  return () => (DEV ? query() : (result ??= query()));
}

export const getStories = async () =>
  (await getCollection('work')).sort((a, b) => a.data.order - b.data.order);

export const getProjects = async () =>
  (await getCollection('projects')).sort((a, b) => a.data.order - b.data.order);

export const getPosts = once(async () =>
  (await getCollection('blog', ({ data }) => live(data.draft, data.published)))
    .sort(newestFirst<Post>((p) => p.data.published)));

export const getShelves = once(async () => {
  const books = await getCollection('books', ({ data }) => live(data.draft));
  const started = newestFirst<Book>((b) => b.data.started);
  const finished = newestFirst<Book>((b) => b.data.finished);
  return {
    all: books,
    reading: books.filter((b) => b.data.status === 'reading').sort(started),
    finished: books.filter((b) => b.data.status === 'finished').sort(finished),
    favourites: books.filter((b) => b.data.favourite).sort(finished),
    planned: books
      .filter((b) => b.data.status === 'planned')
      .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id)),
  };
});

export const hasNotes = (book: Book) => Boolean(book.body?.trim());

/** The newest published Now entry, if any. */
export const getNow = async () =>
  (await getCollection('now', ({ data }) => live(data.draft, data.date)))
    .sort(newestFirst((n) => n.data.date))[0];

/** Header links, also used in the footer, which adds RSS and Now. Writing and Bookshelf appear once they have a published entry. */
export async function getNav() {
  const [posts, shelves] = await Promise.all([getPosts(), getShelves()]);
  return [
    { href: '/work/', dewey: '331.7', name: 'Work' },
    ...(posts.length ? [{ href: '/blog/', dewey: '808', name: 'Writing' }] : []),
    ...(shelves.all.length ? [{ href: '/bookshelf/', dewey: '028', name: 'Bookshelf' }] : []),
    { href: '/contact/', dewey: '384', name: 'Contact' },
  ];
}
