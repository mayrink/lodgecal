---
name: LodgeCal
description: A plain, dignified register of a Masonic Lodge's Brothers, families and dates
colors:
  blue-lodge-indigo: "#2e3a8c"
  blue-lodge-indigo-hover: "#232d70"
  blue-lodge-indigo-dark: "#6a78d9"
  header-indigo-dark: "#1f2658"
  working-tool-gold: "#c1912e"
  working-tool-gold-hover: "#a87c24"
  working-tool-gold-dark: "#e8c86a"
  on-primary: "#ffffff"
  on-accent: "#1a1b1e"
  page: "#f9fafc"
  page-dark: "#16181d"
  surface: "#ffffff"
  surface-dark: "#1b1e24"
  ink: "#212529"
  ink-dark: "#e6e8ec"
  ink-secondary: "#495057"
  ink-secondary-dark: "#a8adb8"
  rule: "#e2e5e9"
  rule-dark: "#343c4a"
  indigo-tint: "#eef0fa"
  indigo-tint-dark: "#262c38"
  sleeping-slate: "#e3e6ee"
  gold-tint: "#fbf3e0"
  gold-tint-dark: "#242a35"
  success: "#28a745"
  success-dark: "#5fc27e"
  danger: "#d9534f"
  danger-dark: "#e57373"
typography:
  hero:
    fontFamily: "Source Serif 4, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "2.75rem"
    fontWeight: 500
    lineHeight: 1.2
  display:
    fontFamily: "Source Serif 4, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "2.375rem"
    fontWeight: 600
    lineHeight: 1.15
  headline:
    fontFamily: "Source Serif 4, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
  date:
    fontFamily: "Source Serif 4, Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "1.3125rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Source Sans 3, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
  body:
    fontFamily: "Source Sans 3, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: "Source Sans 3, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
  meta:
    fontFamily: "Source Sans 3, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "Source Sans 3, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    letterSpacing: "0.04em"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "14px"
  pill: "999px"
spacing:
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.75rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.blue-lodge-indigo}"
    textColor: "{colors.on-primary}"
    typography: "{typography.ui}"
    rounded: "{rounded.md}"
    padding: "0 1.375rem"
    height: "2.875rem"
  button-primary-hover:
    backgroundColor: "{colors.blue-lodge-indigo-hover}"
  button-accent:
    backgroundColor: "{colors.working-tool-gold}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    height: "2.875rem"
  button-accent-hover:
    backgroundColor: "{colors.working-tool-gold-hover}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "2.875rem"
  button-secondary-hover:
    backgroundColor: "{colors.indigo-tint}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 0.875rem"
    height: "2.875rem"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "1.75rem 2rem"
  pill:
    textColor: "{colors.ink-secondary}"
    typography: "{typography.meta}"
    rounded: "{rounded.pill}"
    padding: "0.2rem 0.65rem"
  table-header:
    backgroundColor: "{colors.indigo-tint}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    padding: "0.875rem 1.5rem"
---

# Design System: LodgeCal

## Overview

**Creative North Star: "The Secretary's Desk"**

LodgeCal is the working desk of a Lodge Secretary: the book is open, the names are legible, and everything needed for the next greeting or the next meeting is within reach. It is a tool first. Ceremony shows only in the two Lodge colours and in serif names and dates.

The mood is dignified and plain: calm, formal and readable. No Masonic ornament, textures or decorative effects. Density is moderate, with enough room to read on a phone and enough on one screen to scan a month. Light and dark themes carry the same hierarchy.

**Key Characteristics:**
- Indigo header bar with a gold underline on the current page
- Serif headings and dates, sans-serif for everything you operate
- Flat white surfaces separated by hairline rules and pale tints
- Editing happens in place or in a side pane
- Controls at least 2.75rem tall, for touch and for older eyes

## Colors

Blue Lodge and brass: one deep indigo for action, one gold for marking the place, on near-white paper.

### Primary
- **Blue Lodge Indigo** (`blue-lodge-indigo`): header bar, sign-in panel, primary buttons, checked controls, sorted-column arrows. In dark mode buttons use the lighter indigo and the header the deeper one.

### Secondary
- **Working-Tool Gold** (`working-tool-gold`): card top borders, week rules, link underlines, focus outlines, and the "add" button. On the indigo header it is always the pale gold (`working-tool-gold-dark`), in both themes.

### Neutral
- **Page** and **Surface**: near-white canvas under white cards.
- **Ink** and **Secondary Ink**: names and copy; then dates, relationships and helper text.
- **Rule**: hairline borders and row dividers.
- **Indigo Tint**: table header rows and hover fills.
- **Sleeping Slate** (`#e3e6ee`; dark `#262c38`): rows of members who are asleep or departed. The "Zz" or cross after the name says which; the shade never carries that alone.
- **Gold Tint**: the "You" pill and callout boxes in light mode. In dark mode (`gold-tint-dark`) it is not gold at all: it is Slate Stone (`#242a35`), a cool blue-grey fill for the current-week highlight and callout boxes, with gold kept only as the thin rule or underline that marks it. Darkening pale gold produces brown; slate avoids that while keeping the same hierarchy.

### Semantic
- **Success** and **Danger**: confirmations, errors, destructive actions, failed sign-ins.

### Named Rules
**The Bookmark Rule.** Gold marks a place or an edge. It is never body text and never a large background. This rule is absolute in dark mode: no warm fill (amber, bronze, taupe, warm grey, darkened gold) may stand in for the light-mode gold tint. Use Slate Stone for the fill and gold only for the edge.

## Typography

**Display Font:** Source Serif 4 (with Iowan Old Style, Palatino, Georgia)
**Body Font:** Source Sans 3 (with system-ui)
**Mono Font:** IBM Plex Mono (with ui-monospace), for temporary passwords only

**Character:** A bookish serif for what the Lodge records, a quiet sans for what you do with it. Both web fonts load from Google Fonts.

### Hierarchy
- **Hero** (500, 2.75rem): the sign-in panel headline only.
- **Display** (600, 2.375rem; 1.875rem at 768px and below): page titles.
- **Headline** (600, 1.375rem): section and week headings, card names.
- **Date** (600, 1.3125rem, serif): the birthday date in each row, and the Lodge name in the header.
- **Title** (600, 1rem, sans): third-level headings.
- **Body** (400, 1rem, 1.5): copy. Page introductions stop at 50.5rem wide.
- **UI** (600, 0.9375rem): buttons; inputs and navigation use the same size.
- **Meta** (400, 0.875rem): secondary lines, labels, pills.
- **Label** (600, 0.8125rem, uppercase, 0.04em): table column headers.

### Named Rules
**The Two Voices Rule.** Serif for names, dates and headings; sans for controls, tables and labels. Numbers that line up use tabular figures.

Use `--font-ui` for interface text and `--font-serif` for names, dates and headings.

## Layout

One centred column, 1200px at most, with 2rem side padding (1rem at 768px and below). A single-row header sits above; a ruled footer below.

- **Birthdays:** main list beside a narrow events column (3rem gap), wrapping to one column when space runs out. Rows are grouped by week under a gold rule. A row stacks date and person, and goes to three columns once its container reaches 46rem: a narrow date column (6rem), then person with phone and email, then notes, the last two of equal width. Today's row is a tinted band between two gold rules.
- **Family and person pages:** a vertical stack of cards, one per person.
- **Administration:** a tab row (members, events, settings, access log), then a list or table.
- **Sign-in and setup:** two equal panels that wrap on narrow screens.

Table rows align at the top: the first line of every column sits level.

At 768px and below the navigation becomes a hamburger menu, forms go to one column, and the member lists become stacked cards. Other tables, such as the access log, scroll sideways inside their frame.

## Elevation & Depth

Flat. Depth comes from hairline borders and tints. A soft shadow is reserved for what floats above the page or stands alone: the sign-in card, dialogs, the side pane and toasts.

### Shadow Vocabulary
- **Floating** (`box-shadow: 0 1px 3px rgba(33, 37, 41, 0.06), 0 8px 24px rgba(33, 37, 41, 0.05)`): the `--shadow` variable; darker in dark mode.

### Named Rules
**The Flat Desk Rule.** A card resting on the page has a border and no shadow.

## Shapes

Modest corners. Controls are gently rounded (8px), cards and table frames more so (14px), pills are fully round. The one signature edge is a 3px gold line along the top of a card. Current navigation is marked with a 3px bar: below the link on desktop, to its left in the mobile menu.

## Components

Plain and practical: clear labels, modest corners, no flourishes.

### Buttons
- **Shape:** 8px corners, 2.875rem tall.
- **Primary:** indigo fill, white text.
- **Accent:** gold fill, dark text; used for adding things.
- **Secondary:** transparent with a rule border; hover adds indigo tint and an indigo border.
- **Danger:** solid red to confirm a deletion; outlined to start one.
- **States:** hover darkens, press moves down 1px, disabled is 45% opacity. Transitions are 140ms.

### Inputs / Fields
- **Style:** surface fill, rule border, 8px corners, 2.875rem tall, label above.
- **Focus:** 2px gold outline.
- **Error:** a red-bordered message box on a pale red fill.

### Cards / Containers
- **Style:** surface fill, rule border, 14px corners, 1.75rem by 2rem padding.
- **Gold top:** for a person's card and inline creation forms only.
- **Callout:** gold tint in light mode, Slate Stone (`gold-tint-dark`) in dark mode, no border, for an aside. The current-week highlight follows the same pairing, with gold top and bottom rules and no vertical borders.

### Pills
- Small, fully round, outlined. The "You" pill takes a gold tint and border. Countdowns are plain text, bold when the birthday is near.

### Tables
- Framed with a 14px radius, indigo-tint header in uppercase labels, hairline row dividers.

### Navigation
- Indigo bar, 0.9375rem links. Header controls (language, theme, sign out) have no border, only the hover wash. Hover adds a 14% white wash; the current page gets a pale gold bar and bold text.

### Overlays
- A side pane (a modal dialog) for viewing and editing without losing the list; a dialog to confirm something destructive; a toast, bottom right, to confirm a save.

## Do's and Don'ts

### Do:
- **Do** use the CSS variables, so both themes follow.
- **Do** keep controls at least 2.75rem tall on touch screens.
- **Do** show a visible focus outline on every control.
- **Do** write every new label in Portuguese, English and Spanish, and allow for the longest.
- **Do** honour reduced-motion settings.

### Don't:
- **Don't** add Masonic symbols as decoration, background textures or decorative effects.
- **Don't** use gold as text on light surfaces.
- **Don't** darken the gold tint for dark mode; that is how the brown highlight happened. Dark fills are cool slate, gold stays an accent.
- **Don't** shadow a card that sits on the page.
- **Don't** open a dialog for routine editing that can happen in place.
- **Don't** rely on colour alone to say something failed or is inactive.
