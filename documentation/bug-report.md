# LodgeCal — Bug Report

**Reviewed:** 2026-11-17 (every item verified against the code on branch `development`)
**Scope:** only issues confirmed in the code are listed. An earlier draft of this report contained generic findings that did not hold up; they are summarised at the end so they are not re-raised.

| Level | Meaning |
|---|---|
| 🟠 High | Wrong data shown to users |
| 🟡 Medium | Data inconsistency |
| 🟢 Low | Cosmetic, documentation, or minor inconsistency |

---

## 🟠 High

### BUG-001: Feb 29 birthdays show the wrong age on Feb 28 — RESOLVED 2026-12-24
**Resolution:** `ageOn` counts from the observed day (Feb 28 in non-leap years); tested.

**Where:** `src/lib/server/upcoming.js` (~line 183, `ageOn(person.birth_date, date)`) and `ageOn` in `src/lib/dates.js`.

**Problem:** In non-leap years a Feb 29 birthday is deliberately observed on Feb 28 (`occurrenceInYear`). But `ageOn` uses Temporal's `until`, which only increments the age on Mar 1. Verified: `ageOn('2000-02-29', '2023-02-28')` returns **22**, while `ageOn('2000-02-29', '2023-03-01')` returns 23. The dashboard therefore says "Turns 22" on the day the person turns 23 (visible to admins and to a Brother for their own household).

**Fix:** compute the age for the *observed* occurrence date (treat Feb 28 as the birthday in non-leap years), or add that rule to `ageOn`. Add a test in `src/lib/dates.test.js`; the current Feb 29 tests only check dates, not ages.

---

## 🟡 Medium

### BUG-002: Creating a person and attaching them to a household is not atomic — RESOLVED 2026-12-17
**Resolution:** all five paths now use `insertHouseholdPerson()` (`repos/people.js`), which inserts and attaches in one transaction and checks the target user first. Covered by `audit-fixes.test.js`.

**Where:** `insertPerson()` followed by `addHouseholdMember()` in `src/routes/me/+page.server.js` (~42), `src/routes/family/+page.server.js` (~167), `src/routes/people/[id]/+page.server.js` (~170), `src/routes/people/new/+page.server.js` (~33) and `src/routes/admin/+page.server.js` (~448).

**Problem:** these calls run outside a transaction. `addHouseholdMember` can return `{ ok: false }` (for example, a second active spouse), after which the handler returns an error but the new person row stays in the database, unattached and invisible to the household. Account-creation flows (`/users`, `/admin`, `/brothers`, `/setup`) already use transactions, so only this path is affected.

**Fix:** wrap both calls in `db.transaction` (a `transaction()` helper already exists in `src/lib/server/db.js`) and throw or roll back when attach fails. Alternatively, check the spouse rule before inserting.

### BUG-009: Issuing a temporary password to a sleeping/inactive member silently produces an unusable password — RESOLVED 2026-12-24
**Resolution:** the reset is refused for anyone not active, and the edit panel says why instead of offering the button; tested.

**Where:** `resetPassword` in `src/routes/admin/+page.server.js` and `src/routes/users/+page.server.js`; `login()` in `src/lib/server/auth.js`.

**Problem:** `login()` rejects any user whose person status is not `ACTIVE` with the generic "Invalid email or password." The reset actions do not check status, so an admin gets a valid-looking temporary password that can never be used. Found in the real database: a reset for a sleeping member (audit log 17:09:45Z) was followed by two failed logins for that account; the hash and `must_change_password` were updated correctly.

**Fix:** have the reset actions refuse, or at least warn ("this member is sleeping and cannot sign in until reactivated"), when the person is not `ACTIVE`. Keep the login error generic.

### BUG-010: `/brothers` sends full birth dates (including year) to regular users — RESOLVED
**Resolution:** the loader sends only day and month (checked 2026-12-24).

**Where:** `load` in `src/routes/brothers/+page.server.js`.

**Problem:** every row includes `birthDate` and `fullName`/`email`/`phone`, regardless of role. The page only displays day and month, but the full date is in the page data, so any member can derive other members' ages, which the product rule reserves for admins. The edit button itself is correctly restricted (see below).

**Fix:** return `birthDate`, `fullName`, `gender` (the edit-pane fields) only when `isAdmin`; send `birthday` for display only.

---

## 🟢 Low

### BUG-003: Theme color settings are dead code — RESOLVED 2026-11-20
**Resolution:** the pickers and the `theme.accent` / `theme.accentDark` handling were removed from the repo layer, `/admin` and `/settings`. The unused `theme_json` column is left in the schema and is no longer read or written.

**Original report:**
`/settings` still renders two color pickers and stores `theme.accent` / `theme.accentDark`, but nothing applies them: `app.css` hard-codes `--accent` and the layout only toggles `data-theme`. Since the palette change the stored defaults merely mirror the hard-coded values. Remove the pickers and stored fields, or re-wire them.

### BUG-004: `event_people` table is unused and the seed passes ignored data — seed part RESOLVED 2026-12-17
**Resolution:** the seed now passes `personName` instead of the ignored `personIds`. The unused table remains.

`migrations/001_initial.sql` defines `event_people`; events only store a free-text `person_name`. `scripts/seed.js` (~line 87) passes `personIds`, which `createEvent` ignores. The table is only touched on user purge. Remove the table in a new migration (or start using it) and drop `personIds` from the seed.

### BUG-005: Terminology settings are incomplete
`/settings` exposes `illustrious` but not `worshipful`, and `honorificName()` in `src/lib/display.js` only reads `brother` and `sister`. Either expose and use these, or remove them from `DEFAULT_TERMINOLOGY`.

### BUG-006: `ORIGIN` misconfiguration is undocumented as a symptom
The README says `ORIGIN` is required for CSRF checks but does not say what failure looks like (form posts rejected with a 403 behind a proxy). Add a short troubleshooting note; optionally log the configured origin at startup. Note that form posts rely on SvelteKit's built-in origin check, not the custom `verifyCsrf` in `src/lib/server/csrf.js` (which only runs for non-form requests).

### BUG-007: Server timezone fallback
`today()` in `src/lib/dates.js` uses `TZ`, then the runtime time zone, then `America/Sao_Paulo`. A server or container running in UTC without `TZ` set will roll the date over at 21:00 Brasília time. Document `TZ` in the README and `.env.example`.

### BUG-008: No length limits on person input
`validatePersonInput` (`src/lib/server/validation.js`) checks presence, gender, email shape and dates, but not the length of names, phone or notes. Add reasonable maximums.

---

## Checked and rejected (from the earlier draft)

| Earlier claim | Why it was dropped |
|---|---|
| "No validation layer" (CRIT-001) | `src/lib/server/validation.js` exists and every person/event/user form goes through it; only length limits are missing (BUG-008). |
| Feb 29 / March 1 ambiguity (HIGH-001) | Occurrence logic and tests are correct; the real defect is the age (BUG-001). |
| Missing i18n fallback (HIGH-002) | `t()` falls back requested locale → pt-BR → en → key, and all three locale files currently have the same 259 keys. |
| Generic error feedback (HIGH-003) | Handlers return specific `fail(400, { error })` messages; machine-readable error codes would be over-engineering for this app. |
| Session expiry warning (MED-001) | Sessions are a fixed 7 days; a countdown adds little. |
| Soft-delete uniqueness (MED-002) | Names are not unique; only non-empty email is (partial index). An email stays reserved after a soft delete, which is intentional because users can be reactivated. |
| Seed overwrites data (LOW-001) | `scripts/seed.js` exits with "Seed skipped" when any user exists and never deletes data. |

---

## Addendum 2026-12-17: external audit

Two external reports (security + correctness) were validated against the code; confirmed items were fixed (commits `4a09ed7`, `5805443`, `f58f209`). Summary: `~/Downloads/lodgecal_audit_fixes_summary.md`. B-12 (password-policy message) and B-13 (dashboard rescans) were fixed afterwards in `d4d42db`. Still open from that audit: `getDb({ path })` connections are untracked (tests only), and the admin-console purge has no typed-name confirmation.
