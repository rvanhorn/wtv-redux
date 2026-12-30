# WTV Redux Changelog

## [1.0.1] - 2026-12-29

### See Every Sort Option at Once

The **Sort** menu above the videos now shows all seven options when you open it. Before, **Category** was cut off at the bottom until you scrolled inside the menu.

### Also New

- WTV Redux can now update automatically through your userscript manager.

### Fixed

- In **Settings**, the title and the close button stay in place while you scroll, and so do the tabs in **Help and About**. The close button no longer covers the pictures in **How To**.

### Upgrading from 1.0.0

Install 1.0.1 by hand once. After that, your userscript manager installs new versions for you, as long as updates are turned on for WTV Redux.

## [1.0.0] - 2026-12-29

### Pick Up Each Series Where You Left Off

WTV Redux now opens on **Home**. **Continue Watching** shows the next episode of each series you started, above the new releases and the collections. **All Videos** is one click away.

### Set the Speed and Quality of a Video

The video player has a **Speed** and a **Quality** menu at its lower right. The next video keeps what you chose.

### Also New

- A loading screen covers the wait between your click and the video. Choose **Blast Doors** or **Classic** in **Settings › Display**.
- Search lists the matching collections, then the videos. It finds either spelling of a word, such as armor and armour, and can look in **My Watchlist** or **Watched** alone.
- A numbered series starts at its first episode and offers the next one you haven’t watched.
- Large collections are divided into parts, such as Kill Team and Skin Tones.
- Point at a video to save it, mark it watched or open its details.
- Press `/` to search, and use the arrow keys to move from one video to the next.
- **How To** in **Settings › Help and About** explains WTV Redux in pictures.

### What’s Different for You

- **Settings** is a window with four groups: **Display**, **Your Lists**, **Catalog** and **Help and About**.
- Adding a backup in **Settings › Your Lists** also brings back your display settings, and you can undo it.
- The **Collections** filter is now called **Category**.
- On a phone, the bottom bar has a **Collections** tab, and one **Filters** button holds the filters and **Display**. **All Videos** opens from the end of **Home** or from **Collections**.
- Searching, sorting and saving no longer freeze the page for many seconds when your lists are long.

### Fixed

- The full catalog loads again. Warhammer TV rebuilt its site in December 2026, and 0.5.0 could no longer read all of it.
- The browser’s Back and Forward buttons return to the page, the filters and the place you left.
- **All Videos**, your lists and the collections stay open when you’re signed out.
- You can answer the site’s cookie notice while WTV Redux is open.
- A video keeps its age rating and content advice when you come back to its collection.
- When something can’t load, the page says what went wrong.

### Upgrading from 0.5.0

Install this version the way you installed 0.5.0. It replaces the old one, and your Watchlist and Watched list carry over.

## [0.5.0] - 2026-09-20

### Search and Browse Warhammer TV in One Catalog

Find videos and collections in one place, and keep a **Watchlist** and a **Watched** list in your browser.

### Also New

- Filter the videos by collection, viewing status or year, sort them, and choose a grid, a compact grid or a detailed list.
- Open a collection to see its episodes and the video to watch next.
- Open a video’s details to read its synopsis, topics and content guidance.
- In **Settings**, choose an accent color, hide the featured banner, or export and import your lists as a file.
- A new installation shows the names, video counts and years of the collections right away.

### Upgrading from 0.5.0

Warhammer TV rebuilt its site in December 2026, and this version can no longer read the full catalog. Install the [latest release](https://github.com/rvanhorn/wtv-redux/releases/latest) to replace it. Your Watchlist and Watched list carry over.

## [0.4.0]

### Added

- [Repo] A `pnpm run browser` script that keeps one Playwright Firefox open outside agent sandboxes. Browser test runs
  connect to it while its endpoint file exists, which avoids the startup crash inside sandboxed shells.
- [Repo] Browser tests for the userscript's main flows, Oxlint checks, and Oxfmt formatting.
- [Repo] A Firefox Tampermonkey development loader that rebuilds automatically, reloads after successful changes, and keeps
  the last successful bundle after a build failure.
- [Repo] Development-server lifecycle tests for initial failure recovery, failed-build retention, and restart revisions.
- [Repo] A production build that creates `dist/WarhammerTV-Redux.user.js` from the source modules.
- [Repo] GitHub release automation that builds when the package version increases on `main`, attaches the userscript, and uses
  the matching changelog section for release notes.
- [Userscript] A redesigned Settings dialog with label-and-control rows, descriptive text for each setting, and an accent color
  choice of six colors that is stored with the other preferences and included in list exports and imports.
- [Userscript] Dialogs now fade in and out over a blurred, darkened background.
- [Userscript] Modular source under `src/` with API normalization, local storage, routing, reusable components, feature modules, and
  CSS layers.

### Changed

- [Repo] Switched development and release tooling to pnpm 12 and replaced the npm lockfile with `pnpm-lock.yaml`.
- [Repo] [Userscript] Renamed the project to Warhammer TV Redux (WTV Redux) across the README, userscript metadata, runtime identifiers,
  and distribution artifact.
- [Repo] [Userscript] The userscript header and settings screen use the release version from `package.json`.
- [Userscript] Page headings no longer show a focus outline after navigation. Interactive controls retain keyboard focus indicators.
- [Userscript] The featured slider keeps Watch now, More info, and the pause and paging controls on one bottom row, widens the
  description and limits it to three lines, rotates every 12 seconds with a progress ring in the top
  right corner, and crossfades between titles instead of switching instantly.
- [Userscript] Collection counts show available videos without a plus suffix. All Videos uses the same video inventory, includes
  an Other videos group for standalone videos, and clears filters when opened. Collection sorting opens from an icon
  beside the Collections heading.
- [Userscript] Sidebar labels wrap with a protected gap before three-digit count and loading slots. Collection headings remain
  visible, artwork fills its frame, and catalog typography and narrow-screen spacing are more consistent.
- [Userscript] The sidebar collections list has a sort control for page order, A–Z, or recently updated, and the choice is
  saved with the other display preferences.
- [Userscript] Sidebar entries use less vertical space, the top bar breadcrumb sits on one line, and the current location in the
  breadcrumb uses the accent color.
- [Userscript] Icon rendering now uses bundled Lucide definitions for consistent icons without a runtime network dependency.
- [Userscript] Extracted the catalog, series, local-list, import/export, and navigation behavior from the temporary monolithic
  userscript.
- [Userscript] Preserved the existing `whtv-better-ui` storage key for saved data while the userscript metadata uses the WTV Redux
  identity.

## [0.3.0]

### Added

- [Userscript] Homepage catalog data loading through the supplied same-origin data endpoint, with DOM extraction as a fallback.
- [Userscript] Series browsing with isolated episode views, series metadata, season selection, episode lists, deep-link support, and
  episode-count badges.
- [Userscript] Runtime, production year, synopsis, content classification, keywords, parent-series data, and searchable keyword chips
  when available.
- [Userscript] All, Series, and Videos views with distinct View episodes and Watch now actions.
- [Userscript] Contextual hero banners that follow the active view, collection, filters, or personal list.
- [Userscript] Native Warhammer TV logo loading with a text fallback.
- [Userscript] Portable list export and validated import for favorites, watchlist entries, and manual watched entries.

### Changed

- [Userscript] Series counts now distinguish listed episodes from explicit series-wide totals and identify potentially incomplete
  results.
- [Userscript] Series navigation preserves the main catalog, active filters, and scroll position within the session.
- [Userscript] Banner rotation now supports pause controls, eight-second rotation, hover and focus pauses, hidden-tab pauses, and
  reduced-motion preferences.
- [Userscript] Loading and failure states now provide a finite request path, an escape route, and a retry state instead of an endless
  loader.
- [Userscript] Local list imports merge with existing entries and do not replace them.

### Fixed

- [Userscript] Invalid series 25852 no longer appears in the catalog, collection navigation, saved lists, or parent-series links.

- [Userscript] Series count requests are limited to two concurrent requests, use a 12-second timeout, and avoid automatic retries
  after failure.
- [Userscript] Fresh series counts no longer trigger duplicate prefetch requests, and count results remain cached for six hours.
- [Userscript] Fetched HTML is parsed without executing embedded scripts.
- [Userscript] Portable backup URLs remove session-bearing query fields, and imported records reject unsupported URLs, dangerous
  object keys, and untrusted image hosts.
- [Userscript] Native playback and series URLs remain unchanged when catalog links are opened or modified.

### Removed

- [Userscript] The ambiguous Series/Episodes split was replaced with All, Series, and Videos.
- [Userscript] Skeleton loading markup was replaced with a generic loading indicator and explicit loading and error states.

## [0.2.0]

### Added

- [Userscript] Artwork-first library layout with a desktop sidebar, mobile navigation, responsive cards, and an always-visible search
  field.
- [Userscript] Optional featured banner using titles and artwork from the loaded page.
- [Userscript] Grid, compact grid, and detailed list layouts.
- [Userscript] Details dialog with descriptions and additional metadata.
- [Userscript] All, Series, and Episodes switches with collection, watch-status, year, and runtime filters.
- [Userscript] Save and unsave controls with undo, explicit watched controls, display settings, and local-list JSON export.
- [Userscript] Metadata extraction for descriptions, runtime, year, season and episode labels, series context, collections, and
  source progress.

### Changed

- [Userscript] Saved entries retain metadata snapshots so they remain available in My watchlist when their source page is no longer
  loaded.
- [Userscript] The UI reuses its shell and card nodes during source updates and preserves the visible scroll position when new source
  titles appear.
- [Userscript] Local saved and watched state remains in browser storage under the existing site key.
- [Userscript] Original playback links remain intact, and the player route remains outside the overlay.

### Fixed

- [Userscript] Source updates no longer rebuild the entire UI or reset the user's scroll position.
- [Userscript] Own UI mutations are ignored by the source observer, and catalog loading stops after a finite retry budget.
- [Userscript] Legacy saved entries continue to match titles by URL or normalized identity.
- [Userscript] Storage failures are surfaced instead of being reported as successful list changes.
- [Userscript] Search, details, Escape-to-close, filters, responsive layouts, and original-site restoration work across the supported
  local test cases.

### Removed

- [Userscript] The separate plain-text copy is documented as an editor-friendly duplicate, not a second installable userscript.

## [0.1.0]

### Added

- [Userscript] Initial WTV Redux overlay for the Warhammer TV catalog and series pages.
- [Userscript] DOM-based catalog scanning with title, artwork, category, description, year, duration, episode label, series, and
  progress metadata when available.
- [Userscript] Search, collection filters, sorting, grid and list views, and result counts.
- [Userscript] Local saved-title and watched-title lists with persistent browser storage.
- [Userscript] Responsive layouts for desktop and mobile widths.
- [Userscript] Finite loading retries with a retry action and an option to return to the original site.
- [Userscript] Keyboard shortcuts for search and clearing the active search.

### Changed

- [Userscript] The overlay leaves original playback routes and links available to Warhammer TV.
- [Userscript] Catalog updates are merged into the current view instead of replacing earlier source results.

### Fixed

- [Userscript] Catalog updates preserve the current scroll position.
- [Userscript] The overlay does not mount on the player route.
- [Userscript] Missing source metadata remains hidden instead of being fabricated.

[1.0.1]: https://github.com/rvanhorn/wtv-redux/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/rvanhorn/wtv-redux/compare/v0.5.0...v1.0.0
[0.5.0]: https://github.com/rvanhorn/wtv-redux/releases/tag/v0.5.0
