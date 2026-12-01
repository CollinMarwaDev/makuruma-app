# Requirements — UAT 1 Dec 2026 (Invoices)

Source: UAT message (voice note 27 Nov + written summary 1 Dec) and the client's paper invoice IC-0019A (22 Oct 2026, Icheetah Logitech, T 144 ENH/T 215 ENK) as the layout reference. Example from the client: invoice 00005.

## Functional requirements

1. **Consignee typed on the invoice.** Each invoice keeps its own consignee: name, address (several lines), TIN, VRN. New invoices pre-fill the name from the booking's client; the user can change all of it (e.g. paste an address from an email) without touching the client record. Older invoices get the client name copied in, so they print as before.
2. **Simpler client field.** The form no longer shows the client inside a long booking label: the user picks the booking (number, with client) and the client appears read-only next to it with the consignee block.
3. **Printout like the old invoice (IC-0019A).** Company block top-left with logo; boxes on the right: Invoice No / Dated, Delivery Note / Mode of payment, Supplier's Ref / Other reference(s), Loading Con No / Dated (loading date), Settlement No / Delivery Note Date, Despatched through / Destination, Terms of Delivery; Consignee bottom-left with TIN/VRN; lines S/No, Description, Loading date, Quantity (Ton) or Days, Rate ($), Amount ($); Total; Remarks left; E.&O.E, bank details and signatory right. Bigger text (body ≈ 12.5 px, company block and consignee bold/larger). Dates "22nd October, 2026"; company details as on the client's invoice.
4. **Description = truck/trailer numbers only** (e.g. "T 144 ENH/T 215 ENK"). No ETA, route or cargo on the line. The loading date is a separate column, day/month/year (22/10/2026).
5. **Loading date per line**, stored on the invoice line: pre-filled from the truck's loading date in tracking, editable.
6. **Percentages kept.** Editing an advance invoice shows the saved percentage (or flat amount) — it no longer resets to 100 %. Settlement lines show the advance already invoiced for that truck and its share of the trip value, and the line amount shown = value − advance (same as the API computes).
7. **Each invoice keeps its own details.** What prints (consignee, line description, loading date, remarks) is stored on the invoice when it is saved; later changes to the booking, truck, client or another invoice do not change it. Editing an invoice changes only that invoice.
8. **Remarks** stored per invoice; pre-filled "Being the freight charges cost from {loading} to {destination}"; editable.

## Rules
- Amount rules unchanged (advance %, settlement − advances, standing time, adjustment).
- Migrations reversible; old invoices still print.

## Out of scope / to confirm with client
- Invoice number format (system INV-00005 vs paper IC-0019A).
- "Amazon invoice example" — not received; layout follows IC-0019A.
- Company Tel/TIN/VRN changed to the values on IC-0019A (old template had +255 710 001100, TIN 125-593-445, VRN 40-035903-Q) — confirm.

## Done when
- PDF for a two-truck advance and a settlement checked against IC-0019A; edit an advance at 70 % → reopen shows 70 %.
- Two invoices for the same client/truck keep their own consignee/loading date/remarks.
- `php artisan test` (MySQL), `pnpm typecheck`, `pnpm build` pass.
