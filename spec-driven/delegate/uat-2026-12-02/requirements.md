# Requirements — UAT 2 Dec 2026 (meeting notes)

Source: meeting 2 Dec 2026 (Swahili notes + English summary). Builds on `uat-2026-12-01-invoice` (live since 1 Dec ~17:27).
Decisions taken with Collin on 2 Dec: transaction fee = one per order; ZMK → TSh rate typed once per order; duplicate
vendors get a Merge action; an invoice may still override the client's consignee.

## 1. Consignee from the client (action 01)
1. Client details get **Invoicing address (Consignee)**: name, address (multi-line), TIN, VRN — entered once.
2. Every invoice of the client prints it (also invoices made before it was entered, e.g. 007, 00005). Blank → client name.
3. The client name is not changed for printing (it is used by bookings, tracking and expenses).
4. An invoice may tick "Use a different consignee on this invoice only".

## 2. Invoice questions for the accountant (action 09) — not built, waiting
- Show the advance % per truck on advance invoices? Loading or offloading date on balance invoices?

## 4. Tracking reports (actions 02, 03)
5. The tracking Excel file name follows the tab and filters: "MAKURUMA - POLITRA - KASUMBALESA TRACKING 02.12.2026.xlsx".
6. Download Excel asks whether to add trucks already offloaded in the last 7 / 14 days, month or 2 months (same client /
   route / Go-Return filters). Offloaded legs keep their dates and final status, so no new status history is needed.

## 5. Needs booking (action 04)
7. "Unbooked" + "Needs booking" become one tab **Needs booking**: idle trucks (offloaded / never booked) and trucks on the road
   that reached the border without their next booking. Old links `?view=unbooked|urgent` open it.
8. Go / Return switch (booked separately); one **Create Go/Return booking** button next to the search; no per-row links.
9. **Download Excel** per direction: S/N, truck, trailer, driver (phone), booking type, current location, idle days, note.

## 6. Fuel expense orders (actions 05–07)
10. "Fuel" → **"Mafuta"** on the expense type, form headings, Create button and the printed order ("MAFUTA MABENA KIBAHA …").
11. Optional **transaction fee (pesa ya kutolea)**, one per order, off by default; added to the order total.
12. ZMK lines use one **ZMK → TSh rate** per order (USD → TSh likewise). The driver is paid and the form totals in TSh,
    or in USD when every line is USD.
13. Printed form (with prices): fuel amount (with the Kwacha conversion), transaction fee, total.
14. Fuel line description is optional; Mengineo and Vibali still require it.

## 7. Vendor locations (action 08)
15. One vendor, many locations (stations). Existing "location" text becomes the first location.
16. Fuel line: location chosen automatically when the vendor has one, required when it has several.
17. The location prints in the heading: "MAFUTA MABENA KIBAHA".
18. **Merge into another vendor**: a duplicate (e.g. "Mabena Tunduma") becomes a location of the main vendor; its fuel lines,
    payments and orders move; the duplicate is removed. A location used on orders cannot be deleted (rename it).

## Out of scope / next
- V2 accounting (reconciliation, reporting, receipts): separate scope meeting.
- Accountant questions (section 2).
