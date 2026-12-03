# Astrolabe Generator

React + TypeScript + Vite app that draws an astrolabe as SVG. See README.md for the project layout.

## Checks

- `npm run verify` runs Biome (format and lint), the type check and the tests. It must pass before
  any commit, push or pull request. A hook in `.claude/settings.json` runs it automatically and
  blocks the action when it fails; CI runs the same checks on every pull request.
- `npm run check:fix` applies Biome's formatting and safe fixes.

## Conventions

- Keep Biome on its default settings. Do not add rule overrides or formatter options to
  `biome.json`.
- Fix lint errors and warnings rather than silencing them: no `biome-ignore` comments and no
  disabled rules. If a finding truly cannot be fixed, ask before suppressing it.
- Add or update tests in `*.test.ts` next to the code they cover when behaviour changes.
- User-facing text lives in `src/i18n/locales/{en,ja}.json`; keep both languages in step.

## Design direction

- The UI is analog in style.
