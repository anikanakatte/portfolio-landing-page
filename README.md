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

The Projects section is read from GitHub at build time. Set `GITHUB_TOKEN` to avoid GitHub's anonymous rate limit.

## Layout

| Path | What it is |
|---|---|
| `apps/site` | The Astro site |
| `packages/tokens` | Light and dark design tokens (CSS custom properties) |
| `netlify/functions` | The `/resume.pdf` function |
| `.github/workflows/rebuild.yml` | Daily check that rebuilds the site when the projects change |

## Contributing and AI tools

Conventions, architecture, the design system and the roadmap are in [AGENTS.md](AGENTS.md). Coding agents should read it first. `CLAUDE.md` only imports it, so make edits in `AGENTS.md`.

## Credits

The original landing page was based on a template by [Dinesh Pandiyan](https://github.com/flexdinesh).
