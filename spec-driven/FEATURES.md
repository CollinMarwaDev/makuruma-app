# Features

Decision log for the spec-driven workflow. Each entry: status (`discussed` → `specced` → `done`), flow, key decisions, open items.

## contract-enhancements-2026 — status: discussed

Source: `../Makuruma_Logistics_Enhancement_Contract_5.pdf` (sections 2.1 Booking, 2.2 Tracking, 2.3 Expense, 2.4 Invoice).

Key decisions so far:

- Accountant notifications for automatic completion / overdue POD are **in-app only** (no email/SMS).
- Sakania is an alternate border/route, not a further checkpoint in the sequence.
- Custom tracking statuses are admin-managed records (create, rename, order, deactivate).
- Automatic completion and POD-overdue checks run from the Laravel scheduler (`php artisan schedule:work` locally, cron in production).

Open items: per-item implementation plan to be approved before coding (see `delegate/contract-enhancements/`).

## global-kit-list-pages — status: done

Move every remaining list page (Trips, Assets, Staff, Drivers, Clients, Vendors, Expenses, Invoices, Reconciliation, Reports, Users) and Profile onto the global kit: TableSection search + filters, createTable, TabLinks, Pagination, EmptyState, ErrorFallback/GeneralErrorBoundary, SlideOver for details, useConfirmation for delete/approve, toast.

Artifacts: `delegate/global-kit-list-pages/` requirements → plan → tasks (all done 2026-11-10).

## invoice-per-truck-details — status: done

Client decision (2026-11-10): loading/offloading point, cargo, rate and ETA can be the same or different per truck; invoice PDF and tracking sheet show them per truck line (header shows "Multiple – see lines" when they differ). A booking can be invoiced in parts — only the trucks that have finished, while others are still in transit.

Artifacts: `delegate/invoice-per-truck-details/` requirements → plan → tasks (all done 2026-11-10).

## uat-2026-11-tracking-excel-and-half-trips — status: done

UAT feedback (12 Nov 2026), decided by the product owner on 13 Nov:

1. A booking keeps its number when trucks are added or removed (contract 2.1 B-4). No change.
2. A Go leg whose trip already has a Return booked can no longer be deleted, removed or swapped; the user is told which Return booking to fix first. The truck profit report also lists a trip that has only a Return half instead of hiding it. The three split trips on live (T351 EAQ, T975 CFD, T876 DXE) are joined: Go REL19092026 + Return REL21102026.
3. Tracking bulk update (contract 2.2 A/B) in the client's own spreadsheet layout (`makuruma-backend/resources/templates/tracking-template.xlsx`, GOING and RETURN sheets). Download Excel fills it with the open legs (hidden column Y holds each row's ID); Upload Excel previews every change and every rejected row with its reason, then saves only the valid rows. Rows without an ID match the truck's latest leg on that sheet. Blank cells leave values unchanged; dates are day.month.year.

## expense-types-and-templates — status: done

Client meeting (Nov 2026) on contract 2.3 Expense. Decisions: one expense type per order with its own number series (fuel and vibali never mixed); fuel price optional, download popup decides if price shows, price edits need a reason, pending-price alert within 2 weeks; route templates editable by users; "same for all" truck entry; USD never converted on forms (period rate for profit report only); vendor types and payment accounts user-managed; reconciliation stays v2; Assets untouched.

Artifacts: `delegate/expense-types-and-templates/` requirements → plan → tasks (all done 2026-11-17). Samples in `samples/`.

Implementation decisions: lines stay one row per truck (group_key = paper-form line); route templates are a tab in Expense settings; Vibali Tunduma and Congo share one line editor; Congo and form 123 keep USD unconverted (`usd_total`), the profit report converts USD with the period rate at report time; flat (no-truck) lines are split equally over the order's trucks; rejected orders no longer count in trip profit; series start values via `EXPENSE_START_*` in `.env`.

Open (client): fuel forms with/without price (fuel PDF layout provisional); 2nd Other form; 180 penalty row (default: split per truck); one OTH series or per subcategory (default: one); 129 per-truck table shows ZMK and TSh columns; on-spot/emergency still need approval; series start numbers before go-live.

## tracking-statuses-and-excel — status: done

Client request (17 Nov 2026): no Loading / At border / Offloading / Completed. Use Waiting to load, Loaded – waiting for documents, Clearing, Waiting to cross, Waiting to offload, Offloaded. Decisions: Completed is removed (Offloaded is final; accountant notice 5 days after offloading stays, no automatic status change); every tracking download uses the GOING/RETURN template (Export CSV removed); upload = bulk status/location/date update, blank = unchanged.

Artifacts: `delegate/tracking-statuses-and-excel/` requirements → plan → tasks (all done 2026-11-17).

Live data note: the product owner had already renamed Loading/Offloading/Completed labels, added "Loaded, waiting for documents" and changed colours in production (17 Nov). Migration 2026_11_18_090000 matches statuses by key or label, keeps user-chosen labels/colours, adopts the hand-added status and moves its legs. Wrong hidden-ID rows now say why (other sheet, truck removed, booking deleted, other truck).

## expense-truck-orders-multi-truck — status: done

Client request (17 Nov 2026): a Truck expense order can cover several trucks. The order picks its trucks, and each line ticks which of them it is for ("Same for all"), like Trip lines; an amount is per truck and each truck's annual report counts only its own lines. "Initiated by" is always the signed-in user (set by the server, read-only in the form).

## uat-2026-11-20-feedback — status: done (not yet deployed)

UAT feedback 20 Nov 2026: Booking (ETA same-for-all, booking month from average ETA), Tracking (offloaded visible 1 day on Active, status drop-down in Excel, Unbooked / Needs-booking tabs), Expenses (reference no. as form number, auto fuel driver, payment date on mark paid, approver edits after approval, fuel filling date in ledger, driver/agent money, paged list, larger PDF text, Excel mirrors PDFs). Also done 20 Nov: Vibali Congo emergency PDF groups lines of one kind (e.g. Posho) into one truck list with a Pesa column, lists four per row.

Decisions 20 Nov: booking numbers never renumbered; offloaded-visible days default 1 (`.env`); expense Excel mirrors the PDFs. Answers given: route segment is label-only; Past ETA is a badge only.

Artifacts: `delegate/uat-2026-11-20-feedback/` requirements → plan → tasks (all done 2026-11-20). Deploy notes at the end of tasks.md.

## uat-2026-12-18 — status: done (not yet deployed)

Client requests 18 Dec 2026: Vibali printouts in the Excel colours (Congo: yellow / light blue / orange; Tunduma: blue / green / orange), nothing printed below the totals (TO DRIVER row removed; STAYS WITH AGENT already removed 18 Dec), Move up / Move down for expense lines on all three line editors, "Created by" on the bookings list, "Approved by" (name and date) on the expenses list.

Decisions: colours are fixed per kind (no picker); Excel downloads unchanged; extra costs on the Go form only move among themselves. No migration.

Artifacts: `delegate/uat-2026-12-18/` requirements → plan → tasks. Deploy notes: backend and web together (the list needs `approved_at`); run `VibaliPrintoutColoursTest` (no database); the MySQL tests could not run in the cloud workspace.
