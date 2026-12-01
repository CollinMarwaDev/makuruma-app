# Tasks — UAT 2 Dec 2026

- [x] T1 Client consignee: migration 2026_12_02_080000 (clients.consignee_*; clears the client-name copies the 1 Dec release put on invoices, keeps real overrides), Client fillable/validation, `Invoice::consignee()` + `printed_consignee`; invoice PDF uses it; invoice form shows the client's address with an optional override; client form/details section.
- [x] T2 Tracking Excel: `title` → file name (API + web), dialog to add offloaded trucks for a period.
- [x] T3 Needs booking: `BookingNeedsService::combined()` + `workbook()`, `GET /tracking/booking-needs/export?needs=go|return`; one tab, Go/Return switch, Create booking + Download Excel buttons.
- [x] T4 Mafuta: labels (web type, form, PDF/Excel title), order `transaction_fee`, order ZMK/USD rate for fuel (`ExpenseAmountCalculator::prepareFuelLines`), `fuelPrintData`, new fuel PDF breakdown; description optional for fuel.
- [x] T5 Vendor locations: migration 2026_12_02_090000 (vendor_locations, expense_lines.vendor_location_id, expense_orders.transaction_fee, backfill), API sync + merge, web form/list/details/merge dialog, fuel line location select, heading.
- [x] T6 Verify. Done: `php artisan test` (MySQL) 57 passed (new `UatDec02Test`: 5 tests); the new migrations roll back and re-apply; rehearsed 080000 on 1 Dec-shaped data (copied client name cleared → client consignee prints; real override kept); `pnpm typecheck`, `pnpm build`, eslint on changed files pass; screens checked in a browser on demo data (Needs booking, Excel dialog, client form, vendor merge, Mafuta form saved ZMK 5,000 × 138 + fee 15,000 = TSh 705,000, PDF checked).

## Deploy notes (1 Dec release is already live: backend 46f02f7, web 9792519)
1. Back up the live DB; rehearse on a copy: 2 migrations (`2026_12_02_080000`, `2026_12_02_090000`; both use MySQL UPDATE … JOIN).
2. Deploy backend + web app together (Needs booking response gains `all`; vendor form sends `locations`).
3. After deploy:
   - Clients → Politra → Edit → fill "Invoicing address (Consignee)"; re-download invoice 007 and 00005.
   - INV-00005: its client's company name holds the whole address. Set company name back to the short name (e.g. "ACCESS WORLD (Mauritius) Limited") and put the address in the client's Invoicing address (Consignee).
   - Vendors: merge station duplicates (e.g. Mabena Tunduma → Mabena, location Tunduma).
   - Expense settings: check the vendor type name is "Mafuta".
   - Open a ZMK fuel order made before 2 Dec: its rate is pre-filled from the lines; save once if it is edited.
