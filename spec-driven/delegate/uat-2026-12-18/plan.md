# Plan

## Phase 1 — Vibali printout colours (backend)

Purpose: requirements 1–3.
Changes:
- `resources/views/expenses/partials/vibali-head.blade.php`: colour variables per theme (`congo` / `tunduma`); `.title`, `th`, `.subtotal`, `.grand`, `.conversion` use them; text stays black.
- `vc-go-pdf`, `vc-return-pdf`, `vc-emergency-pdf` pass `theme = congo`; `vt-route-pdf`, `vt-general-pdf` pass `theme = tunduma` (to `vibali-head` and `vibali-letterhead`).
- `vibali-letterhead.blade.php`: title bar gets the theme fill.
- `vibali-lines.blade.php`: remove the TO DRIVER row.
- `tests/Feature`: PDF for each Vibali form renders (200, PDF header) and the printout has no "STAYS WITH AGENT" / "TO DRIVER".
Reused components: existing partials and `ExpenseAmountCalculator` print data (unchanged).
Done when: the five Vibali PDFs (Congo go/return/emergency, Tunduma 123/129) are generated from demo data, viewed as images, and match the Excel samples' colours; backend tests pass.

## Phase 2 — Line ordering, creator and approver (web)

Purpose: requirements 4–8.
Changes:
- `use-expense-form.ts`: add `moveRow(key, direction)` (swap with neighbour inside the same extra-cost group); exposed on the form state.
- `vibali-lines.tsx`, `expense-lines.tsx`, `fuel-lines.tsx`: Move up / Move down icon buttons beside Remove; disabled at the ends.
- Save path unchanged: the API already stores lines in the array order (`lines()->create` in a loop) and reads them by id.
- Bookings list (`bookings-table-section.tsx`) and booking details: show `creator.name` (already in `types/booking.ts` and the API `with('creator')`); add only the cell/label.
- `pages/Expenses.tsx`: second line under the creator cell (or an "Approved by" column) with `approver.name` + date; `expense-details.tsx` already shows Approved, kept as is. Backend list response already returns `approver`; add `approved_at` to the list `only([...])`.
Reused components: `RecordCell`, `LabelValueListItem`, existing form hook and line editors.
Done when: lines moved up/down, saved, reopened and printed keep the new order; booking list/details show the creator; expense list/details show approver and date; `pnpm typecheck`, `pnpm build` and eslint on changed files pass; screens checked in a browser on demo data (light and dark).

## Phase 3 — Verify and release

Purpose: deploy both parts together after the checks.
Changes:
- Backend `php artisan test` (MySQL), no migrations (`migrate:status` pending = 0).
- Commit backend and web separately (only files of this feature; `InvoiceForm.tsx` / `InvoiceController.php` stay out); user pushes `main` in both repos.
- Deploy per `deploy-runbook.md` sections 6–7: backend (no migration prompt expected), then web; check web 200, API 401, new log errors 0.
- Update `claude/expense-module-v1-enhancement.md` (live versions, backups, rollback target) and `FEATURES.md`; short WhatsApp note for users.
Reused components: `scripts/deploy-server.sh` in both repos, existing backup step.
Done when: live server reports the new commits, a live Vibali PDF shows the colours, and the rollback target is recorded.

## Dependencies, Risks, Considerations

- Backend and web must be released together only for item 8 (`approved_at` in the list); older web works with the new backend.
- Printout fill colours must stay light so a greyscale scan stays readable.
- Reordering a Go form: extra-cost rows keep printing after the route subtotal, so they cannot move above route rows.
- PHP is not installed on the Mac shell; backend tests and PDF checks run in the cloud workspace per runbook section 4.
- Uncommitted work in `InvoiceForm.tsx` and `InvoiceController.php` belongs to Teddy's request and must not be staged.
