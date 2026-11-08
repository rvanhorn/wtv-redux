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
    fontSize: 12px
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

The system UI face. Page titles 30px, section titles 20px, body 14px, controls 12px at weight 650.
Display sizes appear only in the featured banner title.

## Layout

A fixed overlay over the host page: a 216px sidebar and a workspace with a 76px top bar. Below
960px the sidebar is replaced by a bottom navigation bar. Below 560px the grid shows two columns
and the page header stacks.

## Shapes

Borders, not shadows, separate surfaces; only the dialog panel and toast cast a shadow.
Radii: 4px for small chips, 8px for controls, 10px for cards, 16px for the banner, 18px for dialogs.

## Components

Native elements first: `<details>` menus with radio inputs, `<dialog>` for details and settings,
and plain buttons. Every control shows hover, focus-visible (accent outline), and pressed or
selected states.

## Interaction

- Every mode or state the user can enter is visible on screen without opening anything.
- Every overlay opens from the edge of the control that opened it and closes on Escape and on an outside click.
- Every icon-only button has a visible tooltip or label, and its effect can be undone.

## Motion

Interface motion stays under 300ms. Reduced motion turns off the banner rotation ring and the grid
fade-in.

## Do's and Don'ts

- 2026-11-07 Do: UI text in Title Case for headings, buttons, tabs, and labels. Owner's standing preference.
- 2026-11-07 Don't: a colored bar on the side of a selected item, a card, a quote, or a callout. Use weight, fill, or an outline. Owner's standing preference.
- 2026-11-07 Don't: muted text for headings, labels, or options; muted is for descriptions and help text. Owner's standing preference.
- 2026-11-07 Don't: a tinted background behind a setting row. Owner's standing preference.
- 2026-11-07 Don't: a loading spinner in a state that is not loading. A spinner says work is in progress.
