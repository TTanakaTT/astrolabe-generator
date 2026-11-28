# Astrolabe Generator

A web app that draws an astrolabe (plate, rete, rule and back) as black-and-white SVG line art from your latitude, date and scale settings.

- Interface in English and Japanese
- Export as SVG (true size in mm), PNG (300 dpi) or print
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
```

CI (`.github/workflows/ci.yml`) runs the Biome check, type check, tests and build on every pull request and on pushes to `main`.

## Deployment

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.
In the repository settings, set **Pages → Source** to **GitHub Actions**.

## Project structure

```
src/
  astro/       astronomy calculations and star catalog
  drawing/     SVG drawing engine
  state/       settings, URL sync and derived values
  components/  React UI
  i18n/        interface translations and chart labels
  export/      SVG / PNG / print output
```
