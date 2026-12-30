# Updating the site

Everything you publish regularly is a Markdown file in `apps/site/src/content/`. The file name becomes the address: `my-first-note.md` is published at `/blog/my-first-note/`. You don't need to touch any page code.

## Preview and check

Run these from the repository root (first time: `nvm use`, `corepack enable`, `pnpm install`).

```sh
pnpm dev       # http://localhost:4321, updates as you save. Shows drafts and future posts too.
pnpm build     # builds what will go live. Fails on bad dates, duplicate names and broken links.
pnpm preview   # serves that build
pnpm check     # type check
pnpm test      # rules, contact form (with a fake mail provider) and sample-content builds
```

Pushing to `master` publishes the site.

## Publish an article or note

Create `apps/site/src/content/blog/my-first-note.md`:

```md
---
title: A short, specific title
summary: One sentence for the index, RSS and link previews.
format: note            # note or article
published: 2027-01-15
tags: [react]           # optional
draft: true             # remove this line to publish
---

Write in Markdown. Start sections with ## headings, because the title is already the page heading.
```

- After a meaningful change, add `edited: 2027-02-01`.
- Name the language after the opening code fence (for example ` ```ts `) to get highlighting.
- Images: put them in `apps/site/src/content/blog/images/` and write `![What it shows](./images/chart.png)`. For a link preview image, add `image: ./images/preview.png` at the top.
- Writing appears in the navigation once one post is live. The homepage shows the latest three.

**Scheduling:** a post with a future `published` date stays hidden, using India time. The site is static, so it needs a build on or after that date. Push any change, or run **Rebuild site** from the repository's Actions tab.

## Move a book from planned to finished

Create `apps/site/src/content/books/book-name.md`:

```md
---
title: Book title
author: Author name
status: planned
order: 1                # position in the reading list
---
```

When you start it:

```md
status: reading
started: 2027-01-10
```

When you finish it:

```md
status: finished
started: 2027-01-10
finished: 2027-02-02
rating: 4                               # optional, 1 to 5
favourite: true                         # optional
favouriteReason: Why it stayed with me. # optional
```

- `note: ...` adds a short comment. Text below the second `---` becomes a separate page for the book.
- Covers: put images you're allowed to use in `apps/site/src/content/books/covers/` and add `cover: ./covers/book-name.jpg`. Without one, the title is shown on a plain cover.
- `category` can be `fiction`, `nonfiction` or `technical`. It isn't shown yet.
- The homepage shows the book you started most recently. Now and Bookshelf show every book you're reading.

## Publish a Now update

Create a new file named after the date, such as `apps/site/src/content/now/2027-02-01.md`:

```md
---
date: 2027-02-01
summary: One sentence for the homepage.
---

## What I’m working on

Your update.
```

The newest live entry replaces the previous one, and older files stay as a record. The displayed date always comes from the file. Refreshing this every month or two is plenty.

## Work and projects

- Case studies: `work/*.md`. Experience: `experience.yaml` (the homepage shows a role's `highlight`, or its first bullet). `order` in a case study sets its position everywhere.
- Résumé: replace `apps/site/public/resume.pdf`. Use the version without your phone number and email address.
- Projects: `projects/*.md`. `order` sets the position and `homepage: true` puts one on the homepage. Link to a project with `/work/#file-name`.

## Turn on the contact form

Until this is done, `/contact/` shows a link to LinkedIn instead of the form.

1. Create a [Resend](https://resend.com) account, verify a domain you can send from, and create an API key that can only send email.
2. In Netlify, open the site's environment variables and add these, available to both **Builds** and **Functions**:

   | Variable | Value |
   |---|---|
   | `RESEND_API_KEY` | The API key. Mark it as secret. |
   | `CONTACT_TO_EMAIL` | Where messages should arrive |
   | `CONTACT_FROM_EMAIL` | An address on the verified domain, such as `Website <contact@yourdomain>` |

3. Redeploy, send yourself one message, and check that it arrives and that replying goes to the sender's address.

Never put these values in the repository. Netlify limits each visitor to five attempts a minute (`netlify/functions/contact.mjs`).
