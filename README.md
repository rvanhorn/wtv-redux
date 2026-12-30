# Warhammer TV Redux

Warhammer TV Redux (WTV Redux) is a userscript that adds a searchable catalog overlay to Warhammer TV. It keeps
series metadata, watchlist and watched state, filters, and import/export tools in one place. The original player
gains Speed and Quality menus. Its other controls and the account controls remain unchanged.

> [!IMPORTANT]
> **Account and access notice**
>
> WTV Redux does not provide a Warhammer TV account, subscription, stream, or access to locked content. You need
> your own account and any subscription required by Warhammer TV. The script only organizes catalog data and metadata
> already exposed by the site or your browser session. It does not add unavailable data, bypass player access checks,
> or change playback permissions.

## How to Install

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/), or Greasemonkey.
2. Download `WarhammerTV-Redux.user.js` from the [latest GitHub release](https://github.com/rvanhorn/wtv-redux/releases).
3. Open the file in your userscript manager and confirm the installation.
4. Open [Warhammer TV](https://warhammertv.com/). WTV Redux matches both the `www` and non-`www` site URLs.

For a local build, follow the setup steps in [Development](#development), run `pnpm run build`, and import
`dist/WarhammerTV-Redux.user.js` into your userscript manager.

Watchlist entries, watched marks, the last 50 videos you opened, display preferences, accent color, and the player's
speed and quality stay in this browser. Settings > Your Lists saves a JSON backup of your watchlist, watched marks, and display preferences. When you add
a backup, you first see what the file holds. It adds to your lists without removing anything, and it replaces your display
preferences.

---

## Screenshots

![Home page with a new release, Continue Watching, and New Releases](assets/readme/wtv-redux-01.webp)

_Home opens on the new releases and the next episode of each series you started._

![Angels of Death page with the next episode and the episode list](assets/readme/wtv-redux-02.webp)

_A series offers the next episode you have not watched, then lists every episode in order._

![Video details dialog with playback and list actions](assets/readme/wtv-redux-03.webp)

_Details give the synopsis, content advice, and topics, with buttons to watch, save, or mark watched._

---

## Features

- A Home page with the next episode of each series you started, the new releases, and every collection.
- One search for collections and videos, in every video, My Watchlist, Watched, or one collection.
- Series that run from the first episode, offer the next unwatched one, and mark each episode watched in place.
- Large collections divided into the parts Warhammer TV gives them, such as Kill Team or Skin Tones.
- A loading screen from the click on a video until its player is ready, in two styles.
- Speed and Quality menus in the video player, which keep your choices for the next video.
- Grid, compact, and detailed list layouts with filters and sorting.
- Keyboard use: `/` searches, Skip to Videos passes the navigation, and the arrow keys move between videos.
- Settings in four groups: Display, Your Lists, Catalog, and Help and About, which explains how to use Redux and its
  keyboard shortcuts, and has a button to report a problem.
- A JSON backup of your watchlist, watched marks, and display preferences.
- A bundled series catalog that shows collection names, counts, and years before a collection is opened.

---

## Development

Requires Node.js 24 and pnpm 12.

Install dependencies and Playwright's Firefox build:

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install firefox
pnpm run hooks:install
```

### Local development

```bash
pnpm run dev
```

The command prints a local URL for `WTV-Redux-Dev-Loader.user.js`. Open the URL in Firefox and install the loader in
Greasemonkey or Tampermonkey. Disable the production userscript while the loader is enabled because both scripts
match the same pages. When the loader's version changes, start the command again and open the URL once more.

The tab keeps the current build, so the next page starts it at once, as with the production userscript.
Keep the command running while you edit. A successful build reloads an open Warhammer TV tab. A failed build keeps
the last successful bundle. The server listens only on `127.0.0.1`.

### Checks and tests

- `pnpm run check` checks JavaScript syntax, lint rules, and formatting.
- `pnpm run test:node` runs development-server and data tests.
- `pnpm run test:browser` builds the userscript and runs the deterministic Firefox suite with local fixtures.
- `pnpm run verify` runs the full check and test suite.

The pre-commit hook runs `pnpm run verify` before Git creates a commit. If a check or a test fails, Git stops the
commit so the same failure does not reach GitHub Actions. Run `pnpm run hooks:install` once after cloning the
repository to enable the tracked hook.

The browser suite does not contact the live service or require an account. If Firefox cannot start in the current
environment, run `pnpm run browser` from a normal terminal. It runs Firefox in the background.
Tests connect to that server while its endpoint file exists and ignore older servers with visible windows.

### Build

```bash
pnpm run build
```

The build creates `dist/WarhammerTV-Redux.user.js`. The production userscript bundles the JavaScript and CSS and has
no runtime dependency on this repository or a development server.

---

## Releases

`package.json` owns the stable release version. The build writes that version into the userscript header.

1. Run `pnpm version patch --no-git-tag-version` or set the requested stable version. The `version` script refreshes
   `src/data/catalog.json`; if the refresh fails, run `pnpm run catalog:refresh` after fixing the cause.
2. Add one matching `## [version]` section to `CHANGELOG.md`.
3. Run `pnpm run verify`, commit the source and release files, and push to `main`.

One GitHub workflow runs `pnpm run verify` on each push to `main` and on each pull request. After a push to `main`, it
publishes the tested `dist/WarhammerTV-Redux.user.js` when the package version increases and the matching changelog
section exists. When the checks fail, push the fix with the same version: a version without a release tag is
still published. The first push to a branch establishes its version baseline and does not publish a release. Force pushes
are not supported by the release detector.

---

## Data and privacy

- The homepage adapter reads the data the homepage embeds, then the same-origin `/_root.data` response, and falls back
  to a DOM scan.
- Series requests use the browser's existing same-origin session.
- The script does not download media, replay third-party feed URLs, or bypass player access checks.
- Watchlist, watched, and preference data stays in browser storage unless you export it.
- The learned catalog is stored in same-origin IndexedDB. Clearing Warhammer TV site data or storage eviction can
  remove learned records.
- `pnpm run catalog:refresh` updates the bundled series catalog from the public homepage and series data routes. It
  runs during `pnpm version` and in the scheduled catalog-refresh workflow.
