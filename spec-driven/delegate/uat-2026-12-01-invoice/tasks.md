# Tasks — UAT 1 Dec 2026 (Invoices)

- [x] T1 Migration 2026_12_01_090000: invoices.consignee_name/address/tin/vrn, invoices.remarks; invoice_lines.loading_date; backfill consignee_name from client, loading_date from booking truck.
- [x] T2 InvoiceController: validate/store/update the new fields; default consignee and remarks on create; line loading_date (default truck loading date); eligible trucks return advance_amount.
- [x] T3 PDF `invoice-pdf.blade.php` rebuilt like IC-0019A (sizes, boxes, S/No, loading date column, description = reg nos only).
- [x] T4 Web: types + service; InvoiceForm consignee block, client read-only, loading date per line, remarks; edit keeps percentage / flat amount; settlement shows advance and net amount.
- [x] T5 Invoice details slide-over: consignee, loading date; no ETA.
- [x] T6 Tests: InvoiceUatDec01Test (snapshot kept, percentage stored, settlement advance, old-app edit, PDF). Done: `php artisan test` (MySQL) 52 passed; `tsc -b` and eslint on changed files pass; PDF rendered and compared with IC-0019A (one page). `pnpm build` not run here (run before deploy).
- [x] T7 Deploy notes + project notes.

## Deploy notes
1. Back up DB; 1 migration (`2026_12_01_090000`), backfills consignee name and loading dates.
2. Deploy backend + web together (form sends new fields; old web still works — fields optional).
3. After deploy: open invoice 00005, edit consignee, download PDF; create an advance at 70 %, reopen.
