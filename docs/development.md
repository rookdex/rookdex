# Development

How to run, test and build Rookdex, and how to rebuild its art. What it is and what it does is in the [README](../README.md).

## Commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the dev server |
| `npm test` | Runs the unit tests |
| `npm run check` | Type-checks |
| `npm run build` | Writes the site to `dist/` |
| `npm run preview` | Serves `dist/` the way Cloudflare does |
| `npm run test:smoke` | Runs the Playwright smoke tests against `dist/` |
| `npm run check:links` | Checks every external link in the seed and the built pages |

`preview`, `test:smoke` and `check:links` read `dist/`, so run `npm run build` first. Run `npx playwright install chromium` after each Playwright update.

`check:links` loads each link and reads the page behind it, so a retired page that still answers 200 counts as dead. Add part of a URL to check only the links that contain it.

## Adding a package

Installs stop on a package whose install script nobody has reviewed (`.npmrc`). To add one:

1. Run `npm install --ignore-scripts <package>`.
2. Read its script.
3. Run `npm deny-scripts <package>`. If it needs the script, run `npm approve-scripts <package>` and `npm rebuild <package>` instead.

## Previews and deployment

Pull requests from branches in this repo get a comment that links to their preview build. Merging to `main` deploys to https://rookdex.app through Cloudflare Workers static assets. A merge that only touches `docs/` or the README does not deploy.

Design specs and plans live in [`superpowers/`](superpowers/).

## Brand files

Colors and type are tokens in `src/styles/tokens.css`. Components read tokens and never write a color of their own. The mark is `public/icon.svg` (the app icon) and `src/components/Mark.astro` (in-page, token-colored). The brand spec is [2026-09-21-rookdex-brand-design.md](superpowers/specs/2026-09-21-rookdex-brand-design.md).

### Icons

| Command | What it does |
|---------|--------------|
| `npm run icons` | Rebuilds the PWA set |
| `npm run icons:favicon` | Rebuilds the favicon from `assets/favicon-source.svg` |
| `npm run icons:android` | Renders the monochrome mark (`assets/icon-monochrome.svg`, the mark as one flat shape) and the three app shortcut icons (`assets/shortcut-*.svg`) |

The favicon is the same mark without the palm, which is noise at 16 px.

### Banner

The social banner is rendered from `docs/brand/og.html` to `public/og.png`:

1. Run `node docs/brand/serve.mjs`.
2. Open `http://localhost:4400/docs/brand/og.html`.
3. Call `render()` in the browser console. It posts the canvas back to the server, which writes `public/og.png`.

The Play feature graphic is rendered from `docs/brand/feature.html` to `docs/android/feature-graphic.jpg` the same way.

## README art

The README art lives in `docs/readme/`. To refresh the screenshot after a UI change, run `node docs/readme/capture.mjs`. It screenshots https://rookdex.app on a phone and a desktop viewport with headless Brave, places the shots into `docs/readme/screens.html` and writes `docs/readme/screens.png`. Set `BROWSER_PATH` to use another Chromium browser, or pass a base URL to capture a local preview.

`docs/readme/launch.png` is composed from two Play screenshots instead, and `docs/readme/launch.html` says how to rebuild it.
