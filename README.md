# Astrolabe Generator

A web app that draws an astrolabe (plate, rete, rule and back) as SVG from your latitude, date and scale settings: as black-and-white line art, or in coloured metal with each part cut from its own aged texture and casting its shadow.

- Interface in English and Japanese
- Export as SVG (true size in mm) or PNG (300 dpi)
- The date and time follow the present moment until you set them
- Settings are stored in the URL, so a link reproduces the same drawing

## Development

Requires Node.js 22 or later.

```sh
npm install
npm run dev        # start the dev server
npm run build      # type-check and build into dist/
npm test           # run the tests (Vitest)
npm run check      # check formatting and lint (Biome)
npm run check:fix  # apply formatting and safe lint fixes
npm run verify     # format, lint, type check and tests in one go
npm run texture    # regenerate the default texture, src/materials/texture.svg
```

Every metal surface of the interface (plates, tabs, keys, switches, faders) is cut from one image,
`src/materials/texture.svg`, which `applyTexture` in `src/materials/texture.ts` puts in the CSS
variable `--texture`. Any image can take its place; each surface adds its own light and shade.
The default is drawn by `scripts/texture/` with `agedMetalSvg` in `src/materials/agedMetal.ts`.

In the coloured finish the plate of the drawing is cut from the same texture, and every other part
(mater, throne, ring, rete, rule, alidade) from an older metal of its own, made by `agedMetalSvg` from
the settings in `src/materials/parts.ts`.

`npm run verify` must pass before changes are pushed. CI (`.github/workflows/ci.yml`) runs it, plus the build, on every pull request and on pushes to `main`. For Claude Code, a hook in `.claude/settings.json` runs it before every commit, push or pull request and blocks the action if it fails.

## Deployment

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.
In the repository settings, set **Pages → Source** to **GitHub Actions**.

Opening or updating a pull request into `main` from a branch of this repository deploys that pull
request in place of `main`, so the site always shows the latest change; closing it deploys `main`
again. The workflow runs from `main` (`pull_request_target`), so changes to it take effect after
they are merged. Pull requests from forks are not deployed.

## Project structure

```
src/
  astro/       astronomy calculations and star catalog
  drawing/     SVG drawing engine
  materials/   the texture image every metal surface is cut from
  state/       settings, URL sync and derived values
  components/  React UI
  i18n/        interface translations and chart labels
  export/      SVG / PNG / print output
```
