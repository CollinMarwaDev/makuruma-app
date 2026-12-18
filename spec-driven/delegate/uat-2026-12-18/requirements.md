# Requirements

Source: client messages 18 Dec 2026 (Vibali Excel samples 100 Congo Kurudi and 142 Tunduma; photo of 207 with
"STAYS WITH AGENT") and UAT list. Builds on live backend `15ef64b` and web `dbcaf4b`.

## Goal

Make the Vibali printouts look like the client's Excel forms, let users order expense lines, and show who created
a booking and who approved an expense.

## Functional Requirements

1. Vibali printouts (PDF) use the Excel colours, fixed per kind:
   - Congo (go, return, emergency): yellow title bar, light-blue table and truck-list headers, orange TOTAL cells.
   - Tunduma (route 123, general 129): blue title bar, green table and truck-list headers, orange conversion row, green GRAND TOTAL row.
2. The colours keep the printout readable when scanned and sent to the driver (text stays black on light fills).
3. No "STAYS WITH AGENT" row and no "handed by driver" wording at the end of any Vibali printout; the PDF shows no payee text below the totals.
4. While preparing or editing an expense, each line has Move up / Move down; the first line cannot move up, the last cannot move down.
5. The saved order is the order shown when the expense is reopened and the order printed within each currency block.
6. Reordering works on every line editor: Vibali (Tunduma and Congo), Other (Mengineo) and Mafuta.
7. Booking list and booking details show the user who created the booking (name).
8. Expense list and expense details show the user who approved or rejected it (name and date); a pending expense shows "—".

## Non-functional Requirements

- No database migration: `bookings.created_by`, `expense_orders.approved_by` and the line order already exist.
- Existing expenses, PDFs and bookings keep working; older bookings and expenses show the stored user.
- `pnpm typecheck`, `pnpm build`, backend tests and a PDF check per Vibali kind pass before release.

## Out of Scope

- A colour picker for users (colours are fixed per kind).
- Drag-and-drop ordering.
- Invoice changes (Teddy's request is handled separately; `InvoiceForm.tsx` and `InvoiceController.php` are left untouched).
- Colours on non-Vibali printouts (Mafuta, Other) and on the Excel downloads.

## Assumptions

- Exact colours are taken from the two Excel samples (yellow, light blue, green, blue, orange).
- Rows within the Go form's "extra cost" group keep printing after the route subtotal; ordering is within each group.
- Backend and web app are released together (printout in backend, ordering and display in web).
- "Handed by driver" in the request means the "TO DRIVER" payee row; "STAYS WITH AGENT" is already removed on live.

## Open Questions

- Should the Excel download of a Vibali expense also take the new colours? (default: no)
- Is the "TO DRIVER" row the wording they want removed, or something else at the end of the form? (default: remove it)
