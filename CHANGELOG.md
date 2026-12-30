# WTV Redux Changelog

## [Unreleased]

### Added

- [Userscript] Redux opens on a Home page. Its banner goes through the ten new releases, and below it stand Continue
  Watching, New Releases, and Collections. All Videos is one click away.
- [Userscript] Continue Watching offers the next episode in each series you started, from the videos you open or mark
  watched. Settings can clear the videos you opened.
- [Userscript] An empty Watchlist or Watched page shows new releases and collections to start with.
- [Userscript] A numbered series runs from its first episode, and its banner offers the next one you have not watched. Each
  episode shows its year, length, and age rating, with buttons for Watchlist, Mark Watched, and Details. Extras such as a
  Final Cut follow in the same rows under their own heading.
- [Userscript] The video player has a Speed and a Quality menu beside Full Screen. Quality lists the versions the player
  offers for the video and starts on Automatic. The next video keeps both choices.
- [Userscript] A click on a video shows a loading screen at once, until the player has a picture. Before, the page stood still
  for a few seconds. Settings offers two: Blast Doors and Classic. Back or Escape returns to the videos.
- [Userscript] Large collections are divided into the parts Warhammer TV gives them, such as Kill Team or Skin Tones, with
  a page head that says what the collection is about.
- [Userscript] Marking a title watched shows a notification with Undo.
- [Userscript] A search opens a results page: the number of matches, the matching collections, then the videos, with the
  titles that hold your words first. Buttons say where it looks and move the same search to My Watchlist, Watched, or every
  video.
- [Userscript] Search finds a word in either spelling, such as armor and armour, or Tau and T'au.
- [Userscript] Pointing at a card, or reaching it with the keyboard, shows Watchlist, Mark Watched, and Details together.
  Until now a title could be marked watched only from its details.
- [Userscript] The arrow keys move from one video to the next, across the rows of a page, and Tab offers Skip to Videos
  before the navigation and the banner. It goes to the first video on screen, so it keeps your place further down a page.
- [Userscript] Settings has a Help and About group: how to use Redux, in pictures, the keyboard shortcuts, and About, which
  gives the version, says where your data stays, and has a button to report a problem.
- [Userscript] Settings holds the video layout and the order of videos and collections, and Reset puts the display settings
  back to their defaults.
- [Userscript] Settings shows what is on each of your lists and can clear one, with Undo.

### Changed

- [Userscript] Settings is a window with four groups in a menu at the left, or in tabs on a phone, instead of one long page.
- [Userscript] Adding a backup now also brings back the display settings in the file, and it can be undone.
- [Userscript] A check for new videos says how many it found.
- [Userscript] The bottom navigation has a Collections tab, and a phone lists the collections as rows. All Videos opens from
  the end of Home or from the Collections page.
- [Userscript] On a phone, search and Settings share the top bar, and the buttons there and above the videos are large enough
  for a finger. Settings holds the button that shows the original site.
- [Userscript] The banner on a phone is about half as tall. It shows the title, the main facts, and the buttons in one row;
  the description and topics are in the details.
- [Userscript] On a phone, one Filters button holds the filters and the Display menu, so the videos start higher up. A filter
  that is on stays in view, and a menu opens above the bottom navigation instead of behind it.
- [Userscript] Cards show the whole artwork. The length, Watched, and Saved stand below it, beside the series name.
- [Userscript] The smallest text is 14 pixels instead of 12, in menus, counts, buttons, and settings.
- [Repo] The build and checks use pnpm 12.31.0, which fixes a critical pnpm security advisory, and current versions of
  esbuild, Lucide, Playwright, oxlint, oxfmt, and the GitHub workflow actions.
- [Repo] Git now runs the full verification suite before each commit and stops the commit if a check or test fails.
- [Userscript] The sidebar Collections heading now uses Title Case and the main text color instead of small spaced capitals.
- [Userscript] The link above a collection's title leads back to the page you came from, such as Home or My Watchlist.
- [Userscript] The banner on the Collections page goes through the collections with a new release and names that release.
- [Userscript] Parts, Sort, and Display stand beside a collection's title, so its videos start higher up.
- [Userscript] The Collections filter is called Category, because it lists categories such as New Releases.
- [Userscript] The Display menu also changes the shelves of a collection.
- [Userscript] Searching, sorting, and saving stay quick with long Watchlist and Watched lists. With 330 titles in them, each
  of these actions froze the page for 5 to 28 seconds; now none freezes it for more than one second in total.
- [Userscript] Searching, clearing a search, and sorting freeze the page for much less time when hundreds of videos are
  listed, because cards outside the view are no longer laid out.
- [Userscript] A collection page shows its episodes about three times sooner, straight from the list the page holds.
- [Userscript] A first visit downloads less than half as much data, and a reload within a minute reuses the homepage data.
- [Userscript] On a first visit the full catalog is listed after about 16 seconds instead of 27.

### Fixed

- [Userscript] The browser's Back and Forward buttons return to the page, filters, and place you left. Before, Back could leave
  a collection on screen, or open Home, All Videos, or a collection at the top.
- [Userscript] All Videos, My Watchlist, Watched, and collections stay open when you are signed out. Before, the page turned
  into Home about two seconds after loading, when Warhammer TV changed the address to its sign-in page.
- [Userscript] Going from one collection to another in Firefox no longer shows the first one's images for a moment.
- [Userscript] A video keeps its age rating and content advice when you come back to its collection. Before, they
  disappeared after the first visit.
- [Userscript] Warhammer+ Trailers shows its artwork, like any collection whose artwork is only on its own page.
- [Userscript] A show with more videos than numbered episodes says so under its title, such as 14 videos: 10 episodes and 4
  other videos. Before, the sidebar and the page gave different counts without a reason.
- [Userscript] Pages no longer show the same count twice, and a collection's banner no longer repeats the page title.
- [Userscript] A collection that is fully listed no longer counts as incomplete because the site has no such season. Opening
  one after a reload loaded it again.
- [Userscript] The catalog loads its full data again after Warhammer TV rebuilt its site in December 2026. Episode years,
  release dates, runtimes, and series lists no longer depend on scanning the visible page.
- [Repo] The daily catalog refresh reads the rebuilt site's data addresses instead of failing.
- [Repo] Pre-commit verification now finds pnpm when Git provides a reduced PATH.
- [Userscript] Top-bar utility actions now use their compact icon layout at 1280 pixels, so they keep the required space from the
  centered search field.
- [Userscript] The page footer's Local Watchlist · Settings link is now readable text instead of a gray browser button.
- [Userscript] Top-level pages no longer show a breadcrumb arrow with nothing before it.
- [Userscript] Empty Watchlist, Watched, and search results no longer show a loading spinner, and the empty lists explain
  how to add titles. My Watchlist and Watched no longer show the whole catalog's title count in their header.
- [Userscript] The Watchlist footer now points to Settings for export and import, and the search field shows one clear button.
- [Userscript] Menu headings in the Sort, Display, and filter menus use the main text color.
- [Userscript] The site's cookie notice can be answered while WTV Redux is open. Before, it covered part of the page and
  ignored every press.
- [Userscript] Notifications and their Undo button work while the details or settings dialog is open, and they no longer
  cover the bottom navigation on phones and tablets.
- [Userscript] Phones show Settings and Original Site in the top bar, and the search field has its own row.
- [Userscript] Banner text stays readable over bright artwork, and the main button stays readable under the pointer.
- [Userscript] The close button of the details and settings dialogs stays in view while their content scrolls.
- [Userscript] Pages say what went wrong: a failed homepage request, a collection with missing videos, and a search without
  matches each have their own message. Retry on a failed collection reloads that collection.
- [Userscript] Counts no longer claim "0 videos" while titles load, and one title is "1 title".
- [Userscript] The Sort button shows the chosen order. Arrow keys move through a menu without closing it, and leaving a menu
  with Tab closes it.
- [Userscript] Keyboard focus is visible on the search field, artwork, and sidebar, and it stays on the page after a title
  leaves the Watchlist.
- [Userscript] Reduced motion stops the flicker of placeholders and the spinner, and disables the banner's Pause button.
- [Userscript] The banner says View Episodes for a collection and shows no rotation ring for a single title.
- [Userscript] The same import file can be chosen again after a failed import.
- [Userscript] Small text is at least 12 pixels, card buttons no longer overlap on narrow phones, and the internal names
  Catalog and Library no longer appear as collections.

## [0.5.0]

### Added

- [Repo] A `pnpm run catalog:refresh` script that rebuilds the bundled series catalog from the public Warhammer TV JSON
  routes, runs on every `pnpm version`, and runs daily or on demand in a GitHub workflow that commits a changed
  catalog. The bundled catalog now lists every series the homepage names or links, with its title, video count,
  and year, so a fresh install shows all collections before any series is opened.

### Changed

- [Userscript] The userscript metadata now identifies `rvanhorn` as the author and links to the GitHub repository.
- [Userscript] Video details now pair artwork that fills its frame with the title, collections, and one compact row of watch
  actions. Metadata appears once, using a supplied release date or the production year. Topics use the full width,
  and extended classification guidance appears below the synopsis. Empty date fields, duplicate details, access
  text, and local-storage notes are omitted. The artwork and title stack on narrow screens.
- [Userscript] Featured banners now link their collection name, omit the redundant Video label and More info action, and show the
  year, runtime, and available topics directly. Collection pages show one recommendation: an in-progress video, the
  next available video after a completed item, or otherwise the newest video.
- [Userscript] Catalog controls now use one toolbar with All and Collections, followed by Collections, Viewing Status, Year,
  Sort, and Display. All dropdowns share the same menu design and wrap on narrow screens.
  Removed runtime and access filters, filter chips, and the explanatory text below the toolbar.
- [Userscript] All user-facing buttons, headings, and control labels now use title case. Sort and Display menus have visible labels and
  complete icons.
- [Userscript] All Videos now replaces the duplicate Browse and collection entries, shows the video count in the main navigation,
  and uses the page heading as the current-location label.
- [Userscript] The top bar now centers search, removes its duplicate current-location label, and gives its labeled utility actions
  the same button treatment as the catalog controls.
- [Userscript] Series pages no longer show the redundant details panel. Series controls now stay in the utility row below the
  Episodes heading.
- [Userscript] Series pages now remove unrelated catalog filters, duplicate counts, and the original-page button. The remaining
  episode count is more prominent, while sort and display choices use compact icon menus.
- [Userscript] Standard navigation, search, button, and select controls now use a compact 36-pixel height.
- [Userscript] Card artwork now shows a skeleton placeholder while it loads and fades in instead of appearing at once.
- [Userscript] The settings dialog now places its close button beside the title, drops the page statistics row, and replaces the
  original-site button with the version number, a GitHub repository link, and a changelog link.

### Fixed

- [Repo] Browser test runs, `pnpm run browser`, and ad hoc scripts that use `openFirefox` now stop with one explanation
  before any Firefox process starts when the shell cannot reach the macOS window server or the shared browser
  server, instead of producing a Firefox crash dialog for every test.
- [Userscript] Featured banner information now stays aligned to the top while unused vertical space separates short descriptions
  from the bottom action row, so long titles are no longer pushed upward and clipped.
- [Userscript] The learned catalog no longer loses stored artwork when a page reload learns a video before the stored records
  load, so the featured banner and card artwork stay in place after repeated reloads.
- [Userscript] The learned catalog now stores each video's synopsis and topics, so the featured banner shows the year, runtime,
  topics, and synopsis after a page reload instead of only the title. A series learned before this change is fetched
  once more when it is opened so those details are stored.
- [Userscript] Series pages now show one horizontal All Videos breadcrumb with the current series in the accent color, and no
  redundant episode-browsing helper text.
- [Userscript] Opening a collection now reserves the featured banner space while its videos load, so the episode list does not
  shift down when the banner appears.
- [Userscript] A series whose videos are already stored in the learned catalog is no longer fetched again on every page reload
  or when it is opened again inside the six-hour cache window.
- [Userscript] Catalog cards now stay in place while a series is open, so their artwork is not requested and decoded again when
  the series is closed.
- [Userscript] Episodes restored from the learned catalog now keep their artwork. A series learned before this change is fetched
  once more when it is opened so its artwork is stored.
- [Userscript] An episode learned from a page scan before its artwork loaded no longer counts as having no artwork, so its series
  is fetched again when it is opened. Settings now has an Artwork refresh action that clears stored artwork and
  series counts so every series loads its artwork again when opened.
- [Userscript] Accent colors now apply consistently to active navigation, selected catalog controls, open filters, saved cards, and
  the paused featured control.
- [Userscript] The All Videos breadcrumb now returns from a native series URL to the catalog URL instead of creating an invalid
  series URL with a browse fragment.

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
