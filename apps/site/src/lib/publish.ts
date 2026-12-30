// Publication and ordering rules, kept free of Astro imports so they can be unit tested.
// Every page, the navigation, the homepage, RSS and the sitemap go through these.

export const PUBLISH_TIME_ZONE = 'Asia/Kolkata';

/** Today's date (YYYY-MM-DD) in the publishing time zone. */
export const today = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: PUBLISH_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);

/** Live if it isn't a draft and its date, if it has one, has arrived. */
export const isLive = (draft: boolean, date?: string, on = today()): boolean =>
  !draft && (!date || date <= on);

/** Newest first; undated entries last; ties broken by id so builds are stable. */
export const newestFirst =
  <T extends { id: string }>(date: (entry: T) => string | undefined) =>
  (a: T, b: T): number =>
    (date(b) ?? '').localeCompare(date(a) ?? '') || a.id.localeCompare(b.id);

/** "2026-12-29" -> "29 December 2026" */
export const formatDay = (day: string): string =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));

export const readingMinutes = (text = ''): number =>
  Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220));
