# LodgeCal visual revamp: tracker

Goal: a more polished look that stays readable.

## Next steps

- [x] 1. Critique of the whole app, 2026-12-24: 21/40 (report in `.impeccable/critique/`)
- [x] 2. Direction: evolve Indigo and Gold (decided 2026-12-24)
- [ ] 3. Rework screen by screen
  - [x] Sleep confirmation, `/people/new` blank page, truthful delete dialog (typed name)
  - [x] Brothers is a read-only directory; management is in Admin
  - [x] Birthdays: Today block, quieter rows, privacy note once, tap-to-call and email
  - [x] Admin: labelled row actions and menu, role dots removed, phone tabs and access log
  - [x] Today card restyled to the owner's mock-up (gold rules, phone and email under the name)
  - [x] Error pages (403, 404) and leftover English strings on reachable screens
  - [ ] Decide: delete the unlinked old pages (`/events`, `/event-types`, `/settings`, `/users`, `/people`, `/people/new`, and the unused screens of `/me`, `/family/[id]`); still in English
  - [ ] Sign-in headline, header, forms, person page, gold card edges
- [ ] 4. Polish pass
- [ ] 5. Update `DESIGN.md`

First rework and Admin screen committed and deployed 2026-12-24.
Today card and error pages committed and deployed 2026-12-24.

## Usage log

Tokens are what each helper agent reports. The main conversation is not included: use `/usage` for plan totals.

| Date | Step | Model | Tokens | Time |
|---|---|---|---|---|
| 2026-12-24 | Critique A: design review | Sonnet | 174,877 | 6 min 25 s |
| 2026-12-24 | Critique B: automated checks | Haiku | 65,201 | 2 min 21 s |
| 2026-12-24 | First rework (fixes, Brothers, Birthdays) | Sonnet, main conversation | see `/usage` | |

## Model choice

- Haiku: mechanical work (scans, screenshots, repetitive checks).
- Sonnet: design judgement and code changes.
