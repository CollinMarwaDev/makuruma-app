# Tasks

## Phase 1 — Vibali printout colours (backend)

- [x] 1.1 `vibali-head.blade.php`: add `congo` / `tunduma` colour sets (title, header, subtotal/total, conversion, grand total) and use them in the existing CSS classes; text stays black.
- [x] 1.2 `vibali-letterhead.blade.php`: apply the theme fill to the title bar.
- [x] 1.3 `vc-go-pdf`, `vc-return-pdf`, `vc-emergency-pdf` pass theme `congo`; `vt-route-pdf`, `vt-general-pdf` pass theme `tunduma`.
- [x] 1.4 `vibali-lines.blade.php`: remove the TO DRIVER row.
- [x] 1.5 Feature test (no database, `VibaliPrintoutColoursTest`): each Vibali view carries its colours and has no "STAYS WITH AGENT" / "TO DRIVER".
- [x] 1.6 PDFs rendered from the Excel samples (Congo go, Tunduma route) and viewed as images; the other forms share the same partials.

## Phase 2 — Line ordering, creator and approver (web)

- [x] 2.1 `use-expense-form.ts`: add `moveRow(key, 'up' | 'down')` (swaps with the neighbour in the same extra-cost group) and expose it.
- [x] 2.2 `vibali-lines.tsx`, `expense-lines.tsx`, `fuel-lines.tsx`: Move up / Move down buttons beside Remove, disabled at the ends.
- [x] 2.3 `bookings-table-section.tsx` (there is no separate booking details screen): "Created by" column with `creator.name`.
- [x] 2.4 `ExpenseOrderController@index`: add `approved_at` to the list rows; `types/expense.ts`: add it to the list item.
- [x] 2.5 `pages/Expenses.tsx`: show the approver name and date (or "—") in the list; `expense-details.tsx` stays as is.
- [x] 2.6 `tsc -b` and eslint on the changed files pass. Not done here: `vite build` (Mac node_modules do not run in the Linux shell; the server builds at deploy) and the browser check on demo data (no database here). Booking details: only the list exists, so the creator is shown there.

## Phase 3 — Verify and release

- [ ] 3.1 Backend `php artisan test` (MySQL) passes; `migrate:status` shows 0 pending.
- [ ] 3.2 Commit backend and web separately, only this feature's files (not `InvoiceForm.tsx` / `InvoiceController.php`); user pushes `main` in both repos; confirm with `git ls-remote`.
- [ ] 3.3 Deploy backend then web app per `deploy-runbook.md` sections 6–7 (no migration prompt expected).
- [ ] 3.4 Live checks: web 200, API 401, 0 new log errors, one live Vibali PDF shows the colours.
- [ ] 3.5 Update `claude/expense-module-v1-enhancement.md`, `spec-driven/FEATURES.md` and write the WhatsApp note for users.
