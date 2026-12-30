# anirudh.dev

Source for [www.anirudh.dev](https://www.anirudh.dev), Anirudh Kanakatte's personal site. It's styled as a library card catalog ("The Stacks") and built with [Astro](https://astro.build) as a static site, hosted on Netlify.

## Run it locally

You need Node 22.23.4 (see `.nvmrc`) and pnpm, which comes through corepack.

```sh
nvm use
corepack enable
pnpm install
pnpm dev       # http://localhost:4321
```

`pnpm build` writes the site to `apps/site/dist`, and `pnpm preview` serves that build.

`pnpm check` runs the type check and `pnpm test` runs the tests.

To publish a post, log a book, update the Now page or turn on the contact form, see [docs/CONTENT.md](docs/CONTENT.md).

## Layout

| Path | What it is |
|---|---|
| `apps/site` | The Astro site |
| `packages/tokens` | Light and dark design tokens (CSS custom properties) |
| `apps/site/src/content` | Case studies, projects, posts, books and Now updates |
| `netlify` | The `/api/contact` function |
| `.github/workflows/rebuild.yml` | Manual rebuild, for scheduled posts |

## Contributing and AI tools

Conventions, architecture, the design system and the roadmap are in [AGENTS.md](AGENTS.md). Coding agents should read it first. `CLAUDE.md` only imports it, so make edits in `AGENTS.md`.

## Credits

The original landing page was based on a template by [Dinesh Pandiyan](https://github.com/flexdinesh).
