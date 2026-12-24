# LodgeCal visual revamp: tracker

Goal: a more polished look that stays readable.

## Next steps

- [x] 1. Critique of the whole app, 2026-12-24: 21/40 (report in `.impeccable/critique/`)
- [x] 2. Direction: evolve Indigo and Gold (decided 2026-12-24)
- [x] 3. Rework screen by screen
  - [x] Sleep confirmation, `/people/new` blank page, truthful delete dialog (typed name)
  - [x] Brothers is a read-only directory; management is in Admin
  - [x] Birthdays: Today block, quieter rows, privacy note once, tap-to-call and email
  - [x] Admin: labelled row actions and menu, role dots removed, phone tabs and access log
  - [x] Today card restyled to the owner's mock-up (gold rules, phone and email under the name)
  - [x] Error pages (403, 404) and leftover English strings on reachable screens
  - [x] Unlinked old pages deleted (2026-12-24); `/me` and `/family/[id]` only redirect
  - [x] Sign-in headline and kept email, quieter header, aligned forms, person page facts, settings gold edge
  - [x] Cool slate dark theme (owner's `DESIGN.md` edit: no brown tones)
  - [x] "Superadmin" now reads "Administrator"; phones show the next Lodge event above the list
  - [x] One block for born, phone and email on the person page and My family (`PersonFacts.svelte`); Admin stays a table
- [x] 4. Polish pass: edit pane is a dialog, a title per page, 44px touch targets, font variable tidied
- [x] 5. Update `DESIGN.md`

Everything ticked above is committed and deployed (2026-12-24).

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

## Parked ideas (discuss one by one)

1. Send congratulations from the birthday card (ready-written WhatsApp or e-mail greeting).
2. "Who's next" line on days with no birthday.
3. Greeting when the signed-in person has a birthday.
4. Small gold mark on round birthdays.
5. After saving a note, say it will appear on the birthday card.

## Motion and type (Impeccable `animate` and `typeset`, 2026-12-24)

- [x] New notes arrive lit; menus, dialogs, panels and the phone menu ease in; buttons respond to a press; movement off under reduced motion.
- [x] Smallest text sizes raised, family card name matches `DESIGN.md`, synthetic italic removed, toast shadow no longer brown.
- [ ] Decide: serve the fonts from the app instead of Google Fonts.
- [ ] A few large sizes in `app.css` (1.5, 1.75, 2rem) are not in the `DESIGN.md` scale.

## Owner's corrections (2026-12-24)

- [x] Admin row actions are same-size icons with tooltips (view, edit, notes with a gold dot, menu); replaces the worded buttons from the critique.
- [x] Asleep ("Zz") and departed (cross) are marked and counted separately.
- [ ] Ask: should a departed Brother's family still appear to all members on Birthdays? Today it is hidden.
- [x] Table rows align at the top; "Brothers only" filter in Admin (counts follow it); darker shade for sleeping rows.
