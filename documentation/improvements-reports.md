# LodgeCal — Improvement Suggestions

**Reviewed:** 2026-11-17 (checked against the repository)
**Approach:** not bugs. Only suggestions that fit a small, self-hosted, single-lodge app are kept, ordered by value. Rejected ideas from an earlier draft are listed at the end.

---

## Recommended

### IMP-001: Built-in backup command
The README tells admins to back up `data/` (the `.sqlite` file plus `-wal`/`-shm`). Add `pnpm backup` using better-sqlite3's online backup API (`db.backup()`), which is safe while the app runs and avoids copying WAL files by hand. Write a timestamped file to a configurable directory, and document a cron/systemd example. A restore command is optional; documenting "stop the app and replace the file" is enough.

### IMP-002: Add ESLint
There is no linter (`package.json` has none). Add ESLint with `eslint-plugin-svelte` and a minimal rule set (unused variables, undefined names), plus `pnpm lint`. Keep it permissive at first.

### IMP-003: Tests for the real gaps
Existing tests (`dates.test.js`, `permissions.test.js`) cover dates, permissions, upcoming logic and purge. Add:
- age on Feb 28 and Mar 1 for a Feb 29 birth (see BUG-001);
- a failed household attach must not leave an orphaned person (see BUG-002);
- a script or test asserting the locale files have identical keys, to protect the in-progress localization;
- optionally, route-level tests for the action handlers that currently contain business logic.

### IMP-004: Document deployment gotchas
Add a README troubleshooting section: `ORIGIN` must match the public URL (symptom: 403 on form posts), set `TZ` for the lodge's time zone, and back up the full `data/` directory. Cheap and prevents the most likely support questions.

### IMP-005: Consolidate the admin UI
`/admin` (a ~1,600-line page) now overlaps `/people`, `/events`, `/event-types`, `/users` and `/settings`, each with its own copy of similar actions and different UX (toasts vs. plain "Saved.", `use:enhance` vs. native posts). Decide on one admin surface, remove or redirect the others, and extract shared modal/form components. This also removes duplicated server logic, which is the main source of drift such as BUG-002.

### IMP-006: Dashboard rows link to records for admins
`linkable: false` is hard-coded in `src/lib/server/upcoming.js`. For admins (who prepare greetings) a birthday row should open the person's record and dated knowledge. Keep rows static for regular users to preserve the privacy boundary.

---

## Optional / low priority

- **ADRs:** a short `documentation/adr/` folder recording decisions (plain JS, Temporal, SQLite, privacy model). Fine if contributors appear; otherwise `DESIGN.md` and the README suffice.
- **Search/filter on admin tables:** `/brothers` and `/admin` have it; `/people`, `/events` and `/users` do not. Resolved naturally by IMP-005.
- **Down-migrations:** only worth it if schema changes become frequent. Forward-only migrations plus IMP-001 backups give an adequate safety net.

## Rejected

| Earlier suggestion | Why dropped |
|---|---|
| Services/use-cases layer (`lib/server/services/`) | Large refactor with little payoff at this size; repositories plus IMP-005 address the duplication. |
| Rate limiting on all endpoints | Login throttling exists; the app is a single-lodge deployment behind a reverse proxy, which can rate-limit if needed. |
| Property-based / fuzz testing for dates | Overkill; a few fixed Feb 29 cases would have caught the real bug. |
| Rollback migrations with `pnpm migrate:rollback` | Disproportionate for SQLite; see backups. |
