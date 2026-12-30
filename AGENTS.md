# anirudh.dev

Source for www.anirudh.dev, a personal site built as "The Stacks": a library card-catalog design. GitHub owner: `anikanakatte`.

This file is the shared guide for all coding agents. `CLAUDE.md` only imports it, so make edits here.

## Setup
- pnpm monorepo: `apps/site` is the Astro site (static output), `packages/tokens` holds the light/dark design tokens (CSS custom properties).
- Toolchain: Node 22.23.4 (`.nvmrc`; run `nvm use`), pnpm 10.34.9 via corepack, Astro 7.4.2.
- Commands (repo root): `pnpm dev` (http://localhost:4321), `pnpm build`, `pnpm preview`, `pnpm check` (types), `pnpm test`. Run the last two before handing work back.
- Hosted on Netlify via its GitHub integration: pushes to `master` deploy production, PRs get deploy previews. `netlify.toml` builds with `pnpm build` and publishes `apps/site/dist`.
- Canonical host is `www.anirudh.dev` (the bare domain redirects to it). Canonical URLs, `og:url`, robots.txt and the sitemap use `www`.
- Repo default branch: `master`. Work on a branch from an up-to-date `master` and open a PR.

## Conventions
- Never set `user.email` in this repo. Commits use the GitHub no-reply address from the global git config.
- Icons are inline SVGs (Font Awesome Free 6.5.2, CC BY 4.0). Keep the attribution comment in `apps/site/src/components/SocialIcon.astro`.
- Client JS stays minimal, in `apps/site/public/js/`: `theme.js` (loaded blocking in `<head>`), `contact.js` (contact page) and `copy-code.js` (posts). Pages must work without it. No UI framework runtime.
- Internal links end in a slash (`/work/`). `integrations/check-links.mjs` fails the build on missing pages, missing `#fragments` and duplicate ids.
- Never put a phone number, email address or postal address on the site or in the repo (it's public).

## Security headers
- The Content-Security-Policy is NOT in `netlify.toml`. `apps/site/integrations/csp-headers.mjs` writes it to `dist/_headers` per Netlify `CONTEXT`. Deploy previews also allow `frame-src https://app.netlify.com` for the Netlify Drawer; production stays strict. Two CSP headers would both be enforced, so don't add one to `netlify.toml`.
- Scripts must be same-origin files (`script-src 'self'`). Inline styles are allowed because Astro inlines small stylesheets.
- Adding an external resource means updating `BASE` in `csp-headers.mjs`.

## Content and data
How to publish is in `docs/CONTENT.md`. Schemas are in `apps/site/src/content.config.ts`.
- Pages read collections only through `apps/site/src/lib/content.ts`. Publication and ordering rules are in `lib/publish.ts` (India time). Navigation, homepage, RSS and page generation all use them; the sitemap skips pages marked `noindex`.
- Drafts and future-dated entries show in `pnpm dev` only. Never publish invented posts, books or reviews. Sample content lives in `apps/site/tests/fixtures/` and is only built when `CONTENT_FIXTURES` is set, which `astro.config.mjs` refuses on Netlify.
- Now is linked from the footer only, always as the last link, not from the header.
- Writing and Bookshelf are hidden from navigation until they have a published entry. Their empty pages stay reachable but aren't indexed.
- Projects are a curated local list (`content/projects/`). Nothing is fetched from GitHub.
- The Flipkart AI copilot leads the hero, the case studies and the Flipkart entry. Claims must match the résumé: about 5,000 analysts use Plato (not the copilot), 100,000 rows is capacity (not speed), and he built the copilot's interface (not the AI model). Leave out any analyst workload percentage. If the estimated $3M saving is ever used, credit it to the whole platform. Call him a frontend engineer (`SITE.descriptor`); keep official job titles in `experience.yaml`.
- Résumé: `apps/site/public/resume.pdf`, supplied by the owner and served as is at `/resume.pdf`. Never regenerate it, and check any replacement for a phone number or email address (text, links and metadata). The version with contact details stays out of the repo.
- Contact: `netlify/functions/contact.mjs` wraps `netlify/lib/contact.mjs`, which validates, checks the honeypot and emails through Resend. Netlify Forms wasn't used because it can't enforce the length limits on the server. The form renders only when all three env vars are present at build time. Never log message contents.

## Rebuilds
- `.github/workflows/rebuild.yml` is a manual trigger for the `NETLIFY_BUILD_HOOK` repo secret, for publishing a scheduled post. There are no automatic scheduled builds.

## Design: "The Stacks"
Mockups live in a local, git-ignored `design/` folder (`prototype.html` = home, `blog.html` = reading room, `brief.html` = brief) and are not committed. Use them only for layout and styles; their text is placeholder and must not be copied onto the site. If `design/` is missing, follow the existing components and tokens.

Dewey numbers are small, decorative and hidden from assistive technology: Work 331.7, Projects 005, Writing 808, Bookshelf 028, Now 920, Contact 384.

Visual system:
- Green cabinet bands, brass label holders, card stock with one red header rule, blue ruling and a rod hole. The angled author card is the signature element; case studies and lists use plain ruled rows, not more cards.
- Type: Young Serif (display), Courier Prime (typed card text), Public Sans (UI and all body text). Keep Courier for dates and labels.
- Light and dark themes, both via CSS tokens.

## Roadmap
- Done: homepage, work index and two case studies, Contact, Bookshelf, Writing with RSS, Now.
- Next: turn on contact email delivery (`docs/CONTENT.md`), first books, first post, a styled 404.
- Ideas for later: `/uses`, `/colophon`, privacy-friendly analytics.

### Open questions for the owner
Ask before assuming an answer.
- Bookshelf: which books? Writing: which post comes first?

## History
`design/chat-transcript.md` (local, git-ignored) holds the design discussion behind these decisions. Read it only when you need the reasoning.
