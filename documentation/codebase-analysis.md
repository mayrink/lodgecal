# LodgeCal Codebase & UI Analysis

> **Status note (2026-11-17, verified against the code):** Sections 1–3 were spot-checked and remain accurate in substance, with the route-map additions below. Sections 4 and 5 were re-verified item by item: most original findings are **fixed or obsolete**, and the ones still true are marked. Since the original snapshot: the scaffold in `src/routes/demo/` and `src/lib/vitest-examples/` was removed; UI localization (pt-BR default, English, Spanish) lives in `src/lib/i18n.js` and `src/lib/locales/` (all three files currently have identical key sets, 259 keys, with a `requested → pt-BR → en → raw key` fallback in `t()`); a unified `/admin` registry and a `/brothers` directory were added alongside the older `/people`, `/events`, `/users` routes; all dates go through Temporal; the project moved to pnpm and AGPL-3.0-or-later; `pnpm reset-password <email>` provides command-line recovery.

## 1. Purpose & Core Concept

**LodgeCal** is a self-hosted, single-Lodge web application that replaces a Masonic Lodge’s birthday and milestone spreadsheet. It is designed for the Lodge **Chancellor** (or equivalent officer, `ADMIN` role) and **Lodge Brothers** (`USER` role):

- **Core Goal:** Track Brothers, their immediate households (spouse and children), birthdays, Masonic milestones (*Initiation*, *Elevation*, *Exaltation*), wedding/Lodge anniversaries, and general Lodge events—and surface what is coming up next in a configurable window (default 4 weeks) alongside personal context ("dated knowledge") so the Chancellor and Brothers can prepare meaningful greetings.
- **Deliberately Scoped Household Model:** Every household has **1 User (Lodge Brother)** + **0 or 1 active Spouse** + **0 or more Children** (`src/lib/server/repos/people.js`). It intentionally avoids a general genealogy tree. If a child becomes a Lodge member with their own User account, they are treated as a Brother rather than a dependent (`src/lib/server/upcoming.js`).
- **Strict Role & Privacy Boundaries:**
  - **ADMIN:** Full CRUD over People, Households, Dated Knowledge, Events, Event Types, Users, and Lodge Settings. Only admins see **ages** (computed dynamically, never stored) and **inactive/departed** records.
  - **USER:** Can view the Home dashboard (upcoming birthdays/events without ages or links to other households), view/edit their own profile (`/me`), view/add/edit their own household dependents (`/family` and `/family/[id]`), and manage dated knowledge for their own household. They cannot delete family members or browse any other Brother's record.
- **Dated Knowledge Ledger:** Instead of a single overwritable notes field, personal context (e.g., degrees, achievements, family milestones) is stored as an append-only chronological log per person (`src/lib/server/repos/knowledge.js`).

---

## 2. Architecture & Tech Stack

- **Framework:** SvelteKit 2 + Svelte 5 (Runes mode: `$props`, `$state`, `$derived`, `$effect`) in plain ES2026 JavaScript (no TypeScript, no Tailwind, no UI component libraries), built with `@sveltejs/adapter-node` (`package.json`).
- **Database:** SQLite via `better-sqlite3` in WAL mode (`src/lib/server/db.js`), auto-running SQL migrations from `migrations/` on startup and seeding 7 system event types (`birthday`, `wedding_anniversary`, `lodge_anniversary`, `initiation`, `elevation`, `exaltation`, `general`).
- **Date & Recurrence Engine:** All civil dates (`YYYY-MM-DD`) use `Temporal.PlainDate` (`src/lib/dates.js`) with an explicit **Feb 29 → Feb 28** non-leap-year rule. Server-side validation enforces that *Initiation*, *Elevation*, and *Exaltation* can never recur (`src/lib/server/events.js`).
- **Auth & Security:** Request guard in `src/hooks.server.js` handles first-run redirect to `/setup`, opaque session cookies (`lodgecal_session`), double-submit CSRF tokens, Argon2id password hashing (`src/lib/server/passwords.js`), forced password change on first login (`/change-password`), login throttling, and an `audit_log` table (`src/lib/server/audit.js`).

---

## 3. Current User Interface & Design System

### Aesthetic Direction: *"The Lodge Ledger"* (`DESIGN.md`, `src/app.css`)
- **Palette:** Warm parchment tones (`#f4efe6` background, `#fffdf8` card surface, `#2a2118` deep ink text, `#d9ccb6` tan borders) with a single **Aged Brass** accent (`#8b4513` light / `#c4a574` dark) and a dark mode theme (`html[data-theme='dark']`).
- **Typography:** `Source Serif 4` for headings, brand title, and stat numbers; `Source Sans 3` for body, tables, and inputs; `IBM Plex Mono` for inline code and date pills.
- **Core Components (`src/lib/components/`):**
  - `UpcomingRow.svelte`: The signature "torn desk-calendar day sheet" showing day + month abbreviation alongside the person/event title and relationship context.
  - `FamilyMembers.svelte`: Renders household members with perspective-aware relationship pills (`Spouse`, `Son`, `Daughter`, `Mother`, `Father`, `Brother`, `Sister`).
  - `PersonForm.svelte`: Shared 2-column form grid for person fields.
  - `Icon.svelte` & `Toast.svelte`: Custom 18-glyph stroke icon set and fly-in status toast.

### Screen-by-Screen Map
| Route | Role | Current Layout & UI Pattern |
| :--- | :--- | :--- |
| `src/routes/+layout.svelte` | All | Single-row top header (brand, nav, user name, flag-only language picker, theme toggle, sign out); hamburger menu at `≤768px` (user name, nav, theme and sign-out rows; flag stays in the bar). Site footer on every page (tagline, version, copyright). |
| `/` (Home) | All | 4 stat cards (*Active Brothers*, *Active people*, *This month*, *Next N weeks*) + chronological `UpcomingRow` list + dashed Admin panel for inactive/departed items. |
| `/me` | All | Monogram header + 2-column grid (*Personal Details* card + *Household* card) + *Dated knowledge* sortable table + 5 native `<dialog>` modals. |
| `/family` | All | Sortable table of spouse/children + `Add family member` and `Edit` modals (with a link inside the Edit modal to `/family/[id]`). |
| `/family/[id]` | All | Dependent detail view: 2-column grid (*Personal Details* + *Household*) + *Dated knowledge* table + 4 `<dialog>` modals. |
| `/people` | Admin | Sortable table of all people (with Age & Status) + `Add person` button linking to `/people/new`. |
| `/people/new` | Admin | Full-page card form (`PersonForm` + optional household attachment dropdowns). |
| `/people/[id]` | Admin | Admin person profile: 2-column grid (*Personal Details* + *Household* with trash buttons) + *Dated knowledge* table + 5 `<dialog>` modals. |
| `/events` | Admin | Sortable events table + `Add`, `Edit`, and `Archive` `<dialog>` modals. |
| `/event-types` | Admin | Sortable event types table + inline `Add type` card form at the bottom + `Edit` and `Archive` modals. |
| `/users` | Admin | Sortable users table with 4 inline icon actions (*Edit*, *Reset password*, *Archive/Reactivate*, *Delete*) + `use:enhance` modals + temporary password banner. |
| `/admin` | Admin | Large unified registry (added after the original snapshot): people, families, accounts, knowledge, events, event types and settings actions in one page (~1,600 lines of Svelte, uses `use:enhance`). Overlaps with `/people`, `/events`, `/event-types`, `/users`, `/settings`, which still exist. |
| `/brothers` | All | Brothers directory (added later); sleeping brothers excluded for non-admins; uses `use:enhance`. |
| `/settings` | Admin | Single wide form card for Lodge identity, contact info, upcoming window, and terminology strings. |

---

## 4. UI / UX Issues (re-checked 2026-11-17)

Status per original item, based on grep-level checks (not a visual review):

1. **Inconsistent save feedback — still true.** `/events`, `/event-types`, `/settings` and `/family/[id]` still render a plain `Saved.`; `/me`, `/people/[id]`, `/family`, `/brothers`, `/admin` use `<Toast>`.
2. **Modal ergonomics — partly true.** Backdrop-click-to-close exists only on `/me`. `/events`, `/event-types` and `/family/[id]` have no Cancel button. Close-button styling was not re-checked.
3. **Native POST for modal forms — partly fixed.** `use:enhance` is now used on `/admin`, `/brothers`, `/family`, `/people/[id]` and `/users`. Still plain POSTs: `/me`, `/family/[id]`, `/events`, `/event-types`, `/settings`.
4. **Inconsistent creation flows — still true** (not re-verified in detail, and the new `/admin` page adds yet another pattern).
5. **Missing attach-to-household UI on `/people/[id]` — obsolete.** The `?/attach` and `?/status` actions no longer exist; the server only still loads `heads` (`listHouseholdHeads`), which looks unused by the page.
6. **Navigation between `/me`, `/family`, `/family/[id]` — not re-verified.**
7. **Static dashboard rows / no search — half true.** `linkable: false` is still hard-coded in `src/lib/server/upcoming.js` (lines ~221, 273), and `UpcomingRow` renders no links. Search/filter now exists on `/brothers` and `/admin`, but not on `/people`, `/events`, `/users`.

---

## 5. Technical & Backend Findings (re-checked 2026-11-17)

1. **Custom theme accent — removed (2026-11-20).** The pickers and stored `theme.accent` / `theme.accentDark` were deleted; `app.css` owns the palette. Historical note:  `hooks.server.js` no longer injects anything (the `<html lang="en">` replace is gone). `/settings` and `/admin` still save `theme.accent` / `theme.accentDark`, but nothing reads them: `app.css` hard-codes `--accent` (#C1912E light / #E8C86A dark) and `+layout.svelte` only toggles `data-theme`. The color pickers are dead settings.
2. **Soft-deleted users counted as active — fixed.** All the listed queries (`countActiveBrothers`, `householdIndex`, `personHasUserAccount`, `getHouseholdForPerson`, `listHouseholdHeads`, upcoming brothers stat) now filter `u.deleted_at IS NULL`.
3. **UTC vs local `today()` — fixed.** `today()` uses `TZ`, then the runtime's resolved time zone, then `America/Sao_Paulo`. Caveat: a Docker/server running in UTC without `TZ` set will still roll over at 21:00 Brasília time.
4. **Unused `event_people` — still true.** The table exists (`001_initial.sql`) and is deleted from on user purge (`repos/users.js`), but events only store free-text `person_name`; `scripts/seed.js` still passes an ignored `personIds`.
5. **Terminology gaps — partly stale.** `worshipful` and `illustrious` now exist in all locale files and `STOCK_DEFAULTS`; `/settings` still only exposes `illustrious`, and `honorificName()` still reads only `brother`/`sister`.
6. **Leftover scaffold — fixed.** `src/routes/demo/` and `src/lib/vitest-examples/` are gone.

### New findings (not in the original snapshot)

- **Feb 29 age is off by one on Feb 28 (real bug).** Non-leap years show a Feb 29 birthday on Feb 28, but `ageOn(birth, '2023-02-28')` for a 2000-02-29 birth returns 22 (23 on Mar 1), so the "Turns N" line in `upcoming.js` (~line 183) is one year too low for admins and household owners on Feb 28. Fix: compute the age on the shifted occurrence date (or add a Feb 29 rule to `ageOn`); add a test.
- **Person + household attach is not transactional (real bug).** `insertPerson()` followed by `addHouseholdMember()` runs without a transaction in `/me`, `/family`, `/people/[id]`, `/people/new` and `/admin` (~line 448). If the attach fails (e.g. a second active spouse), the person row is left orphaned. Account-creation flows in `/users`, `/admin`, `/brothers` and `/setup` do use transactions.
- **Form posts skip the custom CSRF check.** `hooks.server.js` only runs `verifyCsrf` for non-form requests; form posts rely on SvelteKit's built-in Origin check, which depends on `ORIGIN` being correct behind a proxy.
