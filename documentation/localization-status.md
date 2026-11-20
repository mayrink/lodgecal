# LodgeCal — Localization (i18n) Status & Roadmap

**Last updated:** 2026-11-20  
**Supported Locales:**
* `pt-BR` (default) — Português (Brasil) 🇧🇷
* `en` — English 🇬🇧
* `es` — Español 🇪🇸

---

## 1. Core Architecture & Rules

1. **Strict Boundary:** Internal code elements (functions, database tables/columns, route URLs, API endpoints, server constants like `PERSON_STATUS`) are NEVER translated. Only user-facing interface text (labels, buttons, headings, placeholders, aria-labels, and user error messages) is localized.
2. **Persistence:** The active locale is stored in the `lodgecal_locale` cookie (1-year lifetime, `SameSite=Lax`).
3. **Locale Switching:** Managed by `src/routes/set-locale/+page.server.js` and accessible on all screens (including unauthenticated login/setup via `PUBLIC_PREFIXES` in `src/hooks.server.js`).
4. **Translation Runtime:** Driven by `src/lib/i18n.js` with eager globbing of `src/lib/locales/*.json`. Fallback order is `active locale -> pt-BR -> en -> key`.
5. **Component Integration:** Idiomatic Svelte 5 runes:
   ```javascript
   import { createTranslator } from '$lib/i18n.js';
   let { data } = $props();
   const t = $derived(createTranslator(data.locale));
   ```

---

## 2. Completed Batches

### ✅ Batch 1: Core Plumbing & Global Navigation
* **Commit:** `d9545cc`
* **Files modified:** `src/app.css`, `src/hooks.server.js`, `src/routes/+layout.svelte`, `src/routes/set-locale/+page.server.js`.
* **Summary:**
  - Added `/set-locale` form action and cookie handler.
  - Added language dropdown with flag emojis (`🇧🇷 Português`, `🇬🇧 English`, `🇪🇸 Español`) in header controls and auth hero foot.
  - Localized skip link, top nav links, superadmin indicator, sign out button, theme toggle tooltips, and auth hero panel.

### ✅ Batch 2: Authentication & Password Screens
* **Commit:** `3ba0d8d`
* **Files modified:** `src/routes/login/*`, `src/routes/setup/*`, `src/routes/change-password/*`, `src/lib/locales/*.json`.
* **Summary:**
  - Localized `/login`, `/setup`, and `/change-password` templates and form labels.
  - Localized all server-side validation and authentication errors (invalid credentials, CSRF, password mismatch, required fields).

### ✅ Batch 3: Home Dashboard (`/`)
* **Commit:** `f5c5104`
* **Files modified:** `src/routes/+page.svelte`, `src/routes/+page.server.js`, `src/lib/components/UpcomingRow.svelte`.
* **Summary:**
  - Localized dashboard headers, lookahead controls, search bar, week groupings, countdown pills, birthday cards, and empty state.
  - Localized lodge events sidebar and family callout card.
  - Passed `locale` into `dashboardData()` so server-formatted dates and relationships are localized.

### ✅ Batch 4A: Brothers Directory (`/brothers`)
* **Commit:** `9584ddc`
* **Files modified:** `src/routes/brothers/+page.svelte`, `src/routes/brothers/+page.server.js`, `src/lib/locales/*.json`.
* **Summary:**
  - Localized brothers directory table, search, sleeping toggle, row actions, and count text.
  - Localized slide-out edit drawer (role, status, dates, fields).
  - Localized destructive purge confirmation modal (warning text, confirmation prompt, and buttons).

### ✅ Batch 4B: Family & Profile Screens
* **Commit:** `8859edc`
* **Files modified:** `src/lib/components/PersonForm.svelte`, `src/lib/components/FamilyMembers.svelte`, `src/routes/family/*`, `src/routes/me/*`, `src/lib/locales/*.json`.
* **Summary:**
  - Localized `PersonForm` and `FamilyMembers` components (relationship pills, remove modal, empty states).
  - Localized `/family` household cards, inline edit forms, birthday card notes lists, add note inputs, and "Add family member" modal.
  - Localized `/me` profile view.

### ✅ Batch 5A: Admin Members & Families Tab (`/admin`)
* **Commit:** `7fadb94`
* **Files modified:** `src/routes/admin/+page.svelte`, `src/routes/admin/+page.server.js`, `src/lib/locales/*.json`.
* **Summary:**
  - Localized tab navigation list and tab headers (`Brothers and families`, `Lodge events`, `Settings`).
  - Localized active/sleeping counts, search filter input, and "New brother" button.
  - Localized "New brother" inline card and all form fields/roles/genders/temporary password hint.
  - Localized brothers and families registry table, columns, badges, contact metadata, and row actions.
  - Localized inline birthday notes drawer (header, date formatting, empty notes, add note placeholder/button).
  - Localized slide-out edit drawer for brothers and family members (roles, statuses, household members list, inline add member form, reset password strip).
  - Localized modal dialog for deleting brothers and removing household members.
  - Localized all server action validation and error responses (`errorKey` + `error` using active locale) for `createBrother`, `updateBrother`, `toggleSleep`, `resetPassword`, `deleteBrother`, `addFamilyMember`, `updateFamilyMember`, `removeFamilyMember`, `addNote`, `editNote`.

### ✅ Batch 5B: Admin Events & Settings Tabs (`/admin`)
* **Commit:** `cb837ea`
* **Files modified:** `src/routes/admin/+page.svelte`, `src/routes/admin/+page.server.js`, `src/lib/locales/*.json`.
* **Summary:**
  - Localized lodge events list, archive checkbox, "New event" inline form, and event row items.
  - Localized event drawer edit form, recurrence toggle labels, date formatting, and delete/reactivate actions.
  - Localized custom event categories manager, category chips, recurrence tags, and "Add category" form.
  - Localized Birthday window slider settings card, default weeks labels, and reactive preview string.
  - Localized Lodge identity & terminology settings panel (lodge name, number, obedience, logo URL, contact email/phone, address, brother prefix, spouse/son/daughter labels).
  - Translated system event types while cleanly preserving custom lodge event categories via `translateEventTypeLabel()`.
  - Localized server action validation and error responses across `createEvent`, `updateEvent`, `archiveEvent`, `reactivateEvent`, `createEventType`, `updateEventType`, `toggleEventType`, and `saveSettings`.

### ✅ Batch 6: Key Parity Unit Test & Final Verification
* **Files modified:** `src/lib/i18n.test.js`, `PRODUCT.md`, `README.md`, `documentation/localization-status.md`.
* **Summary:**
  - Created automated unit test suite in `src/lib/i18n.test.js` covering locale discovery, resolution, fallback order, parameter interpolation, and custom event type labeling.
  - Added recursive key-parity tests asserting 100% dictionary key equivalence between `en.json`, `pt-BR.json`, and `es.json` (404 keys each, 0 missing, 0 extra).
  - Added interpolation placeholder assertion verifying that variable tokens (e.g. `{name}`, `{date}`) match across all locales.
  - Updated `PRODUCT.md` and `README.md` to record that localization across Brazilian Portuguese, English, and Spanish is fully completed.

---

## 3. Localization Status: COMPLETE ✅

All UI surfaces, forms, drawers, modals, error messages, date formatters, and automated verification tests are in place. Full test suite, linter, formatting, and Svelte diagnostics pass with 0 errors.

---

## 3. Post-i18n UI refinements (2026-11-20)

* **Language picker:** flag-only control (native `<select>` laid over the flag icon, so the list still shows language names). On screens `≤768px` it stays in the top bar next to the hamburger.
* **Footer:** `LodgeCal – <tagline> (v<version>)` left, `© 2026 Georges Mayrink` right, on every page. The tagline is the `footer.tagline` key in each locale file.
* **Menu labels:** `nav.openMenu` / `nav.closeMenu` added in all three locales (parity tests still pass).

## 4. Versioning

The footer version is `<major>.<minor>` from `package.json` plus the git commit count as the patch number (see `appVersion()` in `vite.config.js`), exposed as `import.meta.env.VITE_APP_VERSION`. Every commit therefore bumps it automatically; change `version` in `package.json` to move to a new minor or major. It is evaluated when the dev server or build starts, and falls back to the plain `package.json` version when git is unavailable.
