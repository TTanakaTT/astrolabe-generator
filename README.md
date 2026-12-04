# Astrolabe Generator

A web app that draws an astrolabe (plate, rete, rule and back) as SVG from your latitude, date and
scale settings, as black-and-white line art or in coloured metal.

- Interface in English and Japanese
- Export as SVG or PNG, sized to fit an HD, Full HD or 4K screen
- Settings are stored in the URL, so a link reproduces the same drawing

## Development

Requires Node.js 22 or later.

```sh
npm install
npm run dev              # start the dev server
npm run build            # type-check and build into dist/
npm run verify           # format, lint, type check and tests
npm run check:fix        # apply formatting and safe lint fixes
npm run texture          # redraw the metal textures in src/materials/
npm run texture:bitmaps  # redraw their WebP copies for the screen (needs Playwright)
```

`npm run verify` must pass before changes are pushed; CI runs it on every pull request.

## Deployment

Pushing to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`). A pull request from a
branch of this repository is deployed in place of `main` while it is open.

## Project structure

```
src/
  astro/       astronomy calculations and star catalog
  drawing/     SVG drawing engine
  materials/   metal textures (SVG, with WebP copies for the screen)
  state/       settings, URL sync and derived values
  components/  React UI
  i18n/        interface translations and chart labels
  export/      SVG / PNG / print output
```
