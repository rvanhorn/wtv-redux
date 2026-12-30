---
version: alpha
name: WTV Redux
description: A dark, quiet catalog overlay for Warhammer TV viewers who want to find, save, and track videos fast.
colors:
  bg: '#0c0e12'
  surface: '#13161c'
  raised: '#1c2028'
  line: '#272c35'
  text: '#f5f6f8'
  muted: '#a6adb9'
  subtle: '#808a99'
  accent: '#f4ce68'
  accent-text: '#17140d'
  sidebar-bg: '#101217'
  chrome-line: '#1d2129'
  rule: '#20242c'
  scrollbar: '#363d49'
  segment-bg: '#15181f'
  art-bg: '#1c232e'
  panel: '#151920'
  panel-line: '#343b47'
  chip: '#232a35'
  toast-bg: '#282f3a'
  toast-line: '#46515f'
  success-text: '#aae0c6'
  control-bg: '#ffffff0d'
  control-bg-hover: '#ffffff1c'
  control-line: '#ffffff24'
  control-line-hover: '#ffffff45'
  inset-highlight: '#ffffff0a'
  hairline-faint: '#ffffff0c'
  hairline: '#ffffff12'
  veil: '#ffffff1a'
  veil-line: '#ffffff22'
  spinner-track: '#ffffff28'
  glass-line: '#ffffff2b'
  pager-line: '#ffffff2e'
  veil-strong: '#ffffff33'
  highlight: '#ffffff40'
  highlight-strong: '#ffffff66'
  scrim-soft: '#04070b50'
  glass: '#0b0f17cf'
  player-bar: '#2b333fb3'
  backdrop: '#04060a9e'
  hero-bg: '#171e25'
  hero-shade: '#10151b'
  hero-copy: '#c1c6d0'
  hero-button: '#11161de6'
  hero-button-hover: '#1d2530f2'
  hero-pager: '#090d13e6'
  pager-text: '#e4e7ed'
  shadow: '#00000055'
  shadow-strong: '#00000088'
  shadow-dialog: '#020610c0'
typography:
  page-title:
    fontFamily: ui-sans-serif, system-ui, sans-serif
    fontSize: 30px
    fontWeight: 720
    lineHeight: 1.2
  section-title:
    fontFamily: ui-sans-serif, system-ui, sans-serif
    fontSize: 20px
    fontWeight: 650
    lineHeight: 1.3
  body:
    fontFamily: ui-sans-serif, system-ui, sans-serif
    fontSize: 14px
    lineHeight: 1.5
  control:
    fontFamily: ui-sans-serif, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 650
rounded:
  sm: 4px
  md: 8px
  card: 10px
  hero: 16px
  dialog: 18px
spacing:
  sm: 8px
  md: 12px
  lg: 20px
  page: 36px
components:
  button:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.md}'
    padding: 7px 14px
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-text}'
    rounded: '{rounded.md}'
    padding: 7px 14px
  card-control:
    backgroundColor: '{colors.glass}'
    textColor: '{colors.text}'
  watched-flag:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.success-text}'
  hero-copy:
    backgroundColor: '{colors.hero-shade}'
    textColor: '{colors.hero-copy}'
  hero-pager:
    backgroundColor: '{colors.hero-pager}'
    textColor: '{colors.pager-text}'
  page-description:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.muted}'
  page-count:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.subtle}'
  settings-help:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.muted}'
  tag-chip:
    backgroundColor: '{colors.chip}'
    textColor: '{colors.text}'
  toast:
    backgroundColor: '{colors.toast-bg}'
    textColor: '{colors.text}'
---

## Overview

Records the look the project already ships (`src/styles/variables.css`); no value here is new.
The reference is the existing overlay. Its signature is the single accent color, chosen by the
viewer in Settings, on an otherwise neutral dark interface. Density 6, motion 3, variance 2.

## Colors

One dark theme only; the overlay sets `color-scheme: dark`. The accent is the only hue and marks
the current page, selected filters, primary actions, and focus rings. Settings offers six accents
(`src/features/accent.js`); each keeps its own `accent-text` for text on an accent fill.

## Typography

The system UI face. Page titles 30px, section titles 20px, body 14px, controls 14px at weight 650.
Display sizes appear only in the featured banner title. Only the "Redux" badge is smaller than 14px.

## Layout

A fixed overlay over the host page: a 216px sidebar and a workspace with a 76px top bar. Below
960px the sidebar is replaced by a bottom navigation bar, and the toast sits above it. Below 560px
the grid shows two columns, the page header stacks, and only search and Settings stay in the top bar.
Targets in the bars and the toolbar are 44px there. The toolbar's filters and Display fold behind one
Filters button; a filter that is on stays in view beside it. The banner is a compact 184px there: a 20px
title of up to two lines, one line of facts, and one row of buttons. Details holds the description and topics.

## Shapes

Borders, not shadows, separate surfaces; only the dialog panel and toast cast a shadow.
Radii: 4px for small chips, 8px for controls, 10px for cards, 16px for the banner, 18px for dialogs.

## Components

Native elements first: `<details>` menus with radio inputs, `<dialog>` for details and settings,
and plain buttons. Every control shows hover, focus-visible (accent outline), and pressed or
selected states.

A card keeps its artwork clear. Watched, Saved, the runtime, and the series stand in one line below the
title. Hover or keyboard focus shows one bar with Watchlist, Mark Watched, and Details. Touch screens and
two-column phone grids have no hover, so they keep one More button that opens the details.

A shelf is a section title with its count, one row of cards, and an accent button that opens the rest.
A collection with numbered episodes lists all its videos in rows instead: artwork, then the title with its
number, a line with Watched, Saved, the year, the runtime, and the age rating, and the summary. The three
actions of a card stand at the end of the row as icons, always in view. A phone keeps only Mark Watched
there, and the title opens the details.

Banner copy stays readable over any artwork, white included: 3:1 for the title and 4.5:1 for the
rest. The shade and the text shadow in `views.css` provide it. A toast that appears while a dialog is
open sits inside the dialog, because everything outside it cannot be pressed. A page that loaded only
in part says so in a notice under its title, with the button that tries again.

The Parts, Sort, and Display controls of a collection stand on the line of its title. On a phone they
keep a row above the videos. A count or a name stands once on a page: where a show holds more than its
numbered episodes, the line under its title explains the sidebar's count.

The site's own video player gets two buttons beside Full Screen, Speed and Quality. Each shows its choice
and opens its own small menu of radio inputs, as wide as its longest row. The buttons are as wide as
their text and stand 16px apart. In a window narrower than 1100px the site's buttons fill the
bar, so the two stand in a 44px row above it, in the bar's color.

A click on a video covers the window at once with a loading screen, until the player has a picture. Blast
Doors, the default, shuts two halves of the artwork over the page background, which is solid from the first frame
in both screens: Firefox makes a see-through one flash. A lock with a keyhole and two bolts holds the
seam: the key turns and the bolts slide back before the doors part. The name stands on a plate cut like the lock.
Classic grows the clicked picture into the shape of the player. Both keep a Back button at the top left, on a
corner that hides the badge the site prints on its artwork, which the window's edge would cut in two.

## Interaction

- Every mode or state the user can enter is visible on screen without opening anything.
- Every overlay opens from the edge of the control that opened it and closes on Escape and on an outside click.
- Tab reaches Skip to Videos first on a new page. It goes to the first video on screen. On a card, the arrow keys move to the next card in that direction and keep the same button.
- Every icon-only button has a visible tooltip or label, and its effect can be undone.

## Motion

Interface motion stays under 300ms, but for the two loading screens. Reduced motion turns off the banner rotation and its ring,
disables the Pause button with a tooltip that says why, and stops the grid fade-in and every
repeating animation.

## Do's and Don'ts

- 2026-11-07 Do: UI text in Title Case for headings, buttons, tabs, and labels. Owner's standing preference.
- 2026-11-07 Don't: a colored bar on the side of a selected item, a card, a quote, or a callout. Use weight, fill, or an outline. Owner's standing preference.
- 2026-11-07 Don't: muted text for headings, labels, or options; muted is for descriptions and help text. Owner's standing preference.
- 2026-11-07 Don't: a tinted background behind a setting row. Owner's standing preference.
- 2026-11-07 Don't: a loading spinner in a state that is not loading. A spinner says work is in progress.
- 2026-11-07 Do: every color in the stylesheets is a token in `src/styles/variables.css`, scoped to the app root. Owner approved naming the existing colors; the three dark card, runtime, and close-button fills became one `glass` token, and the two off-whites became `text`.
- 2026-11-07 Do: the tracked uppercase "Redux" badge under the sidebar wordmark; it is part of the brand mark. Owner approved. `df-design-ignore: eyebrow-label #whtv-redux-app .whtv-sidebar .whtv-brand-edition`
- 2026-11-07 Do: the skeleton count animation; the global rule in `animations.css` stops it under reduced motion. Owner approved. `df-design-ignore: reduced-motion #whtv-redux-app .whtv-count[data-loading='true']`
- 2026-11-07 Do: muted help text under each settings heading; it is a description, not a label. Owner approved.
- 2026-11-07 Do: the sidebar "Collections" heading in Title Case, main text color, and normal letter spacing. Owner's choice over the tracked uppercase label.
- 2026-12-28 Do: a numbered series runs from its first episode, the banner offers the next unwatched one, and every row has its own Mark Watched button. Owner's pick.
- 2026-12-28 Do: a collection of several parts opens on what it is about and one shelf per part, not on a banner for one of its videos. Owner's pick.
- 2026-12-28 Do: nothing but the site's own artwork on a card at rest; facts go below it and the three actions appear together. Owner's pick.
- 2026-12-28 Do: search results lead the page: the count in the title, where it looked, matching collections, then videos, and no banner. Owner's pick.
- 2026-12-28 Do: the app opens on Home: a banner for the new releases, then rows for Continue Watching, New Releases, and Collections. A phone's banner offers the next episode instead. Owner's pick.
- 2026-12-28 Do: an empty Watchlist or Watched page suggests new releases and collections below its message. Owner's pick.
- 2026-12-28 Do: the bottom navigation holds Home, Collections, Watchlist, and Watched, and a phone lists the collections as rows of artwork, name, and count, with no banner. Owner's pick.
- 2026-12-28 Do: a phone's banner is a compact version of its own, so that the videos start on the first screen. Owner's request.
- 2026-12-28 Do: Settings is a centered window with its four groups, Display, Your Lists, Catalog, and Help and About, in a menu at the left, so that a setting is found by its group and not by scrolling. On a phone the groups are four tabs above the content. Owner's pick.
- 2026-12-28 Do: 14px as the smallest text, so that lengths, counts, and menus are read without leaning in. Owner's pick.
- 2026-12-28 Do: an episode row gives the year, length, and age rating under the title, and its actions are three small icons, because a labeled Mark Watched button on every row outweighed the episodes. A collection's other videos use the same rows. Owner's pick.
- 2026-12-28 Do: the player's Speed and Quality are two buttons with one narrow menu each, because the two lists side by side in one menu looked mismatched. Owner's pick.
- 2026-12-28 Don't: empty room in the player's Speed and Quality buttons for a longer choice; it set the two too far apart. Owner's complaint.
- 2026-12-29 Do: Help and About has three topics, How To, Shortcuts, and About. How To shows each tip in a picture made of the app's own parts, and Shortcuts lights the keys on a drawn keyboard. Owner's pick.
- 2026-12-29 Do: About opens on the name and version over a wall of covers, then has one row with a button each for your data, the original site, and a report, like the rows of the other groups. Owner's pick over boxes, large sentences, and two lists.
- 2026-12-29 Don't: a help topic that gathers fixes for problems. Each fix stands in the group it belongs to, such as missing images in Catalog and lost lists in Your Lists. Owner's request.
- 2026-12-29 Do: a loading screen from the click on a video until its player has a picture, Blast Doors by default. Settings, Display, Loading Screen also offers Classic. Owner's pick over five other designs.
- 2026-12-29 Do: motion for the whole wait on the loading screens, and ways in of up to 700ms. A shorter one was over before it was noticed. Owner's complaint.
- 2026-12-29 Don't: a lock with spokes on the Blast Doors; it looked like a ship's steering wheel. Use a keyhole in a cog that the seam divides, and bolts that slide. Owner's complaint.
