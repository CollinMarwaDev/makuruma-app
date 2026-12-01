import { useEffect, useReducer, useState, type FormEvent } from 'react'
import { createInvoice, updateInvoice, fetchEligibleInvoiceTrucks, type InvoiceLineInput } from '../services/invoiceService'
import { fetchBookings } from '../services/bookingService'
import type { Booking } from '../types/booking'
import type { Invoice, InvoiceType, EligibleInvoiceTruck } from '../types/invoice'
import { INVOICE_TYPES } from '../constants/invoiceTypes'
import { Button } from '~/global/components/button'
import { StatusBadge } from '~/components/tracking/status-badge'
import { ParagraphLoading } from '~/global/components/loaders/paragraph-loader'

interface InvoiceFormProps {
  invoice?: Invoice | null
  onSaved: () => void
}

interface LineState {
  quantity: string
  rate: string
  percentage: string
  isFlatAmount: boolean
  flatAmount: string
  days: string
  /** Stored on the invoice line (UAT 1 Dec); starts from the truck's loading date. */
  loadingDate: string
}

interface TruckSelectionState {
  eligible: EligibleInvoiceTruck[]
  loading: boolean
  selectedIds: string[]
  lineData: Record<string, LineState>
}

type TruckAction =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; payload: EligibleInvoiceTruck[] }
  | { type: 'FETCH_ERROR' }
  | { type: 'TOGGLE_TRUCK'; truckId: string; capacity: string | null; rate: string | null; loadingDate: string | null; invoiceType: InvoiceType }
  | { type: 'UPDATE_LINE'; truckId: string; field: keyof LineState; value: string | boolean }
  | { type: 'SET_INITIAL'; selectedIds: string[]; lineData: Record<string, LineState>; eligible: EligibleInvoiceTruck[] }

function truckReducer(state: TruckSelectionState, action: TruckAction): TruckSelectionState {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loading: true, selectedIds: [], lineData: {} }
    case 'FETCH_SUCCESS':
      return { ...state, eligible: action.payload, loading: false }
    case 'FETCH_ERROR':
      return { ...state, eligible: [], loading: false }
    case 'SET_INITIAL':
      return { eligible: action.eligible, loading: false, selectedIds: action.selectedIds, lineData: action.lineData }
    case 'TOGGLE_TRUCK': {
      const isSelected = state.selectedIds.includes(action.truckId)
      const selectedIds = isSelected
        ? state.selectedIds.filter((id) => id !== action.truckId)
        : [...state.selectedIds, action.truckId]

      const lineData = { ...state.lineData }
      if (!isSelected && !lineData[action.truckId]) {
        lineData[action.truckId] = {
          quantity: action.invoiceType === 'advance' ? (action.capacity ?? '') : '',
          rate: action.rate ?? '',
          percentage: '100',
          isFlatAmount: false,
          flatAmount: '',
          days: '',
          loadingDate: action.loadingDate?.slice(0, 10) ?? '',
        }
      }

      return { ...state, selectedIds, lineData }
    }
    case 'UPDATE_LINE':
      return {
        ...state,
        lineData: { ...state.lineData, [action.truckId]: { ...state.lineData[action.truckId], [action.field]: action.value } },
      }
    default:
      return state
  }
}


function InvoiceForm({ invoice, onSaved }: InvoiceFormProps) {
  const isEditMode = !!invoice

  const [invoiceType, setInvoiceType] = useState<InvoiceType>(invoice?.invoice_type ?? 'advance')
  const [bookingId, setBookingId] = useState(invoice?.booking.id.toString() ?? '')
  const [invoiceDate, setInvoiceDate] = useState(invoice?.invoice_date.slice(0, 10) ?? new Date().toISOString().slice(0, 10))
  const [exchangeRate, setExchangeRate] = useState(invoice?.exchange_rate ?? '')

  const [dealNo, setDealNo] = useState(invoice?.deal_no ?? '')
  const [bivacNo, setBivacNo] = useState(invoice?.bivac_no ?? '')
  const [modeOfPayment, setModeOfPayment] = useState(invoice?.mode_of_payment ?? 'Bank')
  const [deliveryNoteNo, setDeliveryNoteNo] = useState(invoice?.delivery_note_no ?? '')
  const [deliveryNoteDate, setDeliveryNoteDate] = useState(invoice?.delivery_note_date?.slice(0, 10) ?? '')
  const [supplierRef, setSupplierRef] = useState(invoice?.supplier_ref ?? '')
  const [otherRef, setOtherRef] = useState(invoice?.other_ref ?? '')
  const [loadingConNo, setLoadingConNo] = useState(invoice?.loading_con_no ?? '')
  const [settlementNo, setSettlementNo] = useState(invoice?.settlement_no ?? '')
  const [dispatchedThrough, setDispatchedThrough] = useState(invoice?.dispatched_through ?? '')
  const [destination, setDestination] = useState(invoice?.destination ?? '')
  const [termsOfDelivery, setTermsOfDelivery] = useState(invoice?.terms_of_delivery ?? '')

  // UAT 2 Dec: the client's "Invoicing address (Consignee)" prints by default; an invoice may use its own.
  const [ownConsignee, setOwnConsignee] = useState(Boolean(invoice?.consignee_name || invoice?.consignee_address))
  const [consigneeName, setConsigneeName] = useState(invoice?.consignee_name ?? '')
  const [consigneeAddress, setConsigneeAddress] = useState(invoice?.consignee_address ?? '')
  const [consigneeTin, setConsigneeTin] = useState(invoice?.consignee_tin ?? '')
  const [consigneeVrn, setConsigneeVrn] = useState(invoice?.consignee_vrn ?? '')
  const [remarks, setRemarks] = useState(invoice?.remarks ?? '')

  const [bookings, setBookings] = useState<Booking[]>([])
  const [truckState, dispatch] = useReducer(truckReducer, {
    eligible: [],
    loading: false,
    selectedIds: [],
    lineData: {},
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const typeConfig = INVOICE_TYPES.find((t) => t.value === invoiceType)!
  const selectedBooking = isEditMode ? invoice?.booking : bookings.find((b) => b.id.toString() === bookingId)
  const clientName = selectedBooking?.client.company_name ?? ''

  const bookingClient = selectedBooking?.client
  const hasClientConsignee = Boolean(bookingClient?.consignee_name || bookingClient?.consignee_address)
  const clientConsignee = bookingClient
    ? [bookingClient.consignee_name || bookingClient.company_name, bookingClient.consignee_address, bookingClient.consignee_tin && `TIN: ${bookingClient.consignee_tin}`, bookingClient.consignee_vrn && `VRN: ${bookingClient.consignee_vrn}`]
        .filter(Boolean)
        .join('\n')
    : ''

  useEffect(() => {
    fetchBookings().then(setBookings).catch(() => setBookings([]))
  }, [])

  // Edit mode: seed truck selection directly from the invoice's own lines —
  // no need to fetch "eligible" trucks, since these are already committed.
  useEffect(() => {
    if (!isEditMode || !invoice) return

    const selectedIds: string[] = []
    const lineData: Record<string, LineState> = {}
    const eligible: EligibleInvoiceTruck[] = []

    invoice.lines.forEach((line) => {
      const btId = line.booking_truck.id.toString()
      selectedIds.push(btId)
      // Keep what was saved: percentage and flat amount no longer reset to 100 % (UAT 1 Dec).
      const isFlat = Boolean(line.is_flat_amount)
      lineData[btId] = {
        quantity: line.quantity ?? '',
        rate: line.rate ?? '',
        percentage: line.percentage != null ? String(Number(line.percentage)) : '100',
        isFlatAmount: isFlat,
        flatAmount: isFlat ? String(Number(line.amount)) : '',
        days: line.days?.toString() ?? '',
        loadingDate: line.loading_date?.slice(0, 10) ?? '',
      }
      eligible.push({
        id: line.booking_truck.id,
        advance_amount: line.advance_amount,
        capacity: null,
        rate: null,
        truck: line.booking_truck.truck,
        trailer: line.booking_truck.trailer,
        trip: line.booking_truck.trip,
      })
    })

    dispatch({ type: 'SET_INITIAL', selectedIds, lineData, eligible })
  }, [isEditMode, invoice])

  // Create mode only: fetch eligible trucks whenever booking/type changes
  useEffect(() => {
    if (isEditMode) return
    if (!bookingId) return

    let cancelled = false
    dispatch({ type: 'FETCH_START' })

    fetchEligibleInvoiceTrucks(bookingId, invoiceType)
      .then((data) => {
        if (!cancelled) dispatch({ type: 'FETCH_SUCCESS', payload: data })
      })
      .catch(() => {
        if (!cancelled) dispatch({ type: 'FETCH_ERROR' })
      })

    return () => {
      cancelled = true
    }
  }, [bookingId, invoiceType, isEditMode])

  const isFinished = (bt: EligibleInvoiceTruck) => Boolean(bt.offloading_date) || bt.current_status === 'offloaded'

  /** Partial invoicing (contract 2.4): tick only trucks that have offloaded. */
  function selectFinishedOnly() {
    truckState.eligible.forEach((bt) => {
      const id = bt.id.toString()
      if (isFinished(bt) !== truckState.selectedIds.includes(id)) toggleTruck(bt)
    })
  }

  function toggleTruck(bt: EligibleInvoiceTruck) {
    dispatch({ type: 'TOGGLE_TRUCK', truckId: bt.id.toString(), capacity: bt.capacity, rate: bt.rate, loadingDate: bt.loading_date ?? null, invoiceType })
  }

  const advanceOf = (truckId: string) => truckState.eligible.find((bt) => bt.id.toString() === truckId)?.advance_amount ?? 0

  function updateLine(truckId: string, field: keyof LineState, value: string | boolean) {
    dispatch({ type: 'UPDATE_LINE', truckId, field, value })
  }

  function computeAmount(truckId: string): number {
    const line = truckState.lineData[truckId]
    if (!line) return 0

    if (invoiceType === 'advance' && line.isFlatAmount) {
      return parseFloat(line.flatAmount) || 0
    }

    const quantity = parseFloat(line.quantity) || 0
    const rate = parseFloat(line.rate) || 0
    const days = parseFloat(line.days) || 0
    const percentage = invoiceType === 'advance' ? (parseFloat(line.percentage) || 100) / 100 : 1

    if (invoiceType === 'standing_time') return days * rate
    // Same as the API: settlement = trip value − advance already invoiced for the truck.
    if (invoiceType === 'settlement') return Math.max(0, quantity * rate - advanceOf(truckId))
    return quantity * rate * percentage
  }

  const total = truckState.selectedIds.reduce((sum, id) => sum + computeAmount(id), 0)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!bookingId) {
      setError('Select a booking')
      return
    }
    if (!exchangeRate) {
      setError('Enter the exchange rate for this invoice')
      return
    }
    if (truckState.selectedIds.length === 0) {
      setError('Select at least one truck')
      return
    }

    setIsSubmitting(true)

    const lines: InvoiceLineInput[] = truckState.selectedIds.map((id) => {
      const line = truckState.lineData[id]
      return {
        booking_truck_id: id,
        quantity: invoiceType === 'standing_time' ? '0' : line?.quantity || '0',
        rate: line?.rate || '0',
        percentage: invoiceType === 'advance' && !line?.isFlatAmount ? (line?.percentage || '100') : undefined,
        is_flat_amount: invoiceType === 'advance' ? !!line?.isFlatAmount : undefined,
        flat_amount: invoiceType === 'advance' && line?.isFlatAmount ? line?.flatAmount || '0' : undefined,
        days: invoiceType === 'standing_time' ? line?.days || '0' : undefined,
        loading_date: line?.loadingDate || null,
      }
    })

    const sharedPayload = {
      invoice_date: invoiceDate,
      exchange_rate: exchangeRate,
      consignee_name: ownConsignee ? consigneeName.trim() || null : null,
      consignee_address: ownConsignee ? consigneeAddress.trim() || null : null,
      consignee_tin: ownConsignee ? consigneeTin.trim() || null : null,
      consignee_vrn: ownConsignee ? consigneeVrn.trim() || null : null,
      remarks: remarks.trim() || null,
      deal_no: dealNo || undefined,
      bivac_no: bivacNo || undefined,
      mode_of_payment: modeOfPayment || undefined,
      delivery_note_no: deliveryNoteNo || undefined,
      delivery_note_date: deliveryNoteDate || undefined,
      supplier_ref: supplierRef || undefined,
      other_ref: otherRef || undefined,
      loading_con_no: loadingConNo || undefined,
      settlement_no: settlementNo || undefined,
      dispatched_through: dispatchedThrough || undefined,
      destination: destination || undefined,
      terms_of_delivery: termsOfDelivery || undefined,
      lines,
    }

    try {
      if (isEditMode && invoice) {
        await updateInvoice(invoice.id, sharedPayload)
      } else {
        await createInvoice({
          invoice_type: invoiceType,
          booking_id: bookingId,
          ...sharedPayload,
        })
      }
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save invoice')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="bg-destructive/10 text-destructive text-sm rounded-lg p-3 mb-4 ring-1 ring-destructive/20">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Invoice Type</label>
          <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value as InvoiceType)} disabled={isEditMode}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground disabled:opacity-60">
            {INVOICE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Booking</label>
          <select value={bookingId} onChange={(e) => setBookingId(e.target.value)} disabled={isEditMode}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground disabled:opacity-60">
            <option value="">— Select —</option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>{b.booking_number} — {b.client.company_name}</option>
            ))}
            {isEditMode && invoice && (
              <option value={invoice.booking.id}>{invoice.booking.booking_number} — {invoice.booking.client.company_name}</option>
            )}
          </select>
          {clientName && <p className="mt-1 text-xs text-muted-foreground">Client: <span className="text-foreground">{clientName}</span></p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Invoice Date</label>
          <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground" />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Exchange Rate ($→TZS)</label>
          <input type="number" step="0.0001" value={exchangeRate} onChange={(e) => setExchangeRate(e.target.value)}
            placeholder="e.g. 2690" className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
        </div>
      </div>

      <fieldset className="mb-4 rounded-lg ring-1 ring-border p-3">
        <legend className="px-1 text-sm font-medium text-foreground">Consignee</legend>
        {clientConsignee ? (
          <p className="whitespace-pre-line text-sm text-foreground">{clientConsignee}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Select a booking first.</p>
        )}
        {selectedBooking && !hasClientConsignee && (
          <p className="mt-1 text-xs text-status-yellow-pc">
            This client has no invoicing address yet, so only the name prints. Add it once under Clients → Edit → Invoicing address (Consignee).
          </p>
        )}
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={ownConsignee} onChange={(e) => setOwnConsignee(e.target.checked)} className="cursor-pointer" />
          Use a different consignee on this invoice only
        </label>
        {ownConsignee && (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="invoice-consignee-name" className="mb-1 block text-xs text-muted-foreground">Name</label>
              <input id="invoice-consignee-name" type="text" value={consigneeName} onChange={(e) => setConsigneeName(e.target.value)}
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="invoice-consignee-address" className="mb-1 block text-xs text-muted-foreground">Address</label>
              <textarea id="invoice-consignee-address" rows={3} value={consigneeAddress} onChange={(e) => setConsigneeAddress(e.target.value)}
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground" />
            </div>
            <div>
              <label htmlFor="invoice-consignee-tin" className="mb-1 block text-xs text-muted-foreground">TIN</label>
              <input id="invoice-consignee-tin" type="text" value={consigneeTin} onChange={(e) => setConsigneeTin(e.target.value)}
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground" />
            </div>
            <div>
              <label htmlFor="invoice-consignee-vrn" className="mb-1 block text-xs text-muted-foreground">VRN</label>
              <input id="invoice-consignee-vrn" type="text" value={consigneeVrn} onChange={(e) => setConsigneeVrn(e.target.value)}
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground" />
            </div>
          </div>
        )}
      </fieldset>

      <details className="mb-6">
        <summary className="text-sm font-medium text-muted-foreground cursor-pointer mb-2">Additional Reference Details</summary>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
          <input type="text" value={dealNo} onChange={(e) => setDealNo(e.target.value)} placeholder="Deal No" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={bivacNo} onChange={(e) => setBivacNo(e.target.value)} placeholder="Bivac No" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={modeOfPayment} onChange={(e) => setModeOfPayment(e.target.value)} placeholder="Mode of Payment" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={supplierRef} onChange={(e) => setSupplierRef(e.target.value)} placeholder="Supplier's Ref" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={otherRef} onChange={(e) => setOtherRef(e.target.value)} placeholder="Other Reference(s)" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={deliveryNoteNo} onChange={(e) => setDeliveryNoteNo(e.target.value)} placeholder="Delivery Note No" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="date" value={deliveryNoteDate} onChange={(e) => setDeliveryNoteDate(e.target.value)} placeholder="Delivery Note Date" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground" />
          <input type="text" value={loadingConNo} onChange={(e) => setLoadingConNo(e.target.value)} placeholder="Loading Con No" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={settlementNo} onChange={(e) => setSettlementNo(e.target.value)} placeholder="Settlement No" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={dispatchedThrough} onChange={(e) => setDispatchedThrough(e.target.value)} placeholder="Dispatched Through" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Destination" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <input type="text" value={termsOfDelivery} onChange={(e) => setTermsOfDelivery(e.target.value)} placeholder="Terms of Delivery" className="bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
          <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)}
            placeholder="Remarks (blank = “Being the freight charges cost from … to …”)"
            className="md:col-span-3 bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground" />
        </div>
      </details>

      <h3 className="text-sm font-semibold text-foreground mb-2">
        {isEditMode ? 'Trucks on this Invoice' : `Select Truck(s) — not yet invoiced under ${typeConfig.label}`}
      </h3>

      {truckState.loading && <div className="mb-4" role="status" aria-label="Loading eligible trucks"><ParagraphLoading lines={3} /></div>}
      {!isEditMode && !truckState.loading && bookingId && truckState.eligible.length === 0 && (
        <p className="text-sm text-muted-foreground mb-4">All trucks in this booking already have a {typeConfig.label} invoice.</p>
      )}

      {!isEditMode && truckState.eligible.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            You can invoice part of the booking. Trucks you don't tick stay available for a later {typeConfig.label} invoice.
          </p>
          <Button type="button" variant="tonal" onClick={selectFinishedOnly} className="px-3 py-1.5 text-xs">
            Select offloaded only
          </Button>
        </div>
      )}

      <div className="space-y-2 mb-6">
        {truckState.eligible.map((bt) => {
          const truckId = bt.id.toString()
          const checked = isEditMode || truckState.selectedIds.includes(truckId)
          const line = truckState.lineData[truckId]

          return (
            <div key={bt.id} className="ring-1 ring-border rounded-lg overflow-hidden">
              <label className={`flex items-center gap-3 px-3 py-2 text-sm ${isEditMode ? '' : 'cursor-pointer hover:bg-surface'}`}>
                <input type="checkbox" checked={checked} disabled={isEditMode}
                  onChange={() => toggleTruck(bt)} className={isEditMode ? '' : 'cursor-pointer'} />
                <span className="font-medium text-foreground">{bt.truck.reg_no}</span>
                <span className="text-muted-foreground text-xs">{bt.trailer?.reg_no ?? 'no trailer'} · {bt.trip?.trip_code ?? '—'}</span>
                <span className="ml-auto flex flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
                  {(bt.loading_point || bt.offloading_point) && <span>{bt.loading_point ?? '—'} → {bt.offloading_point ?? '—'}</span>}
                  {bt.cargo && <span>· {bt.cargo}</span>}
                  {bt.offloading_date && <span>· offloaded {bt.offloading_date.slice(0, 10)}</span>}
                  {bt.current_status && <StatusBadge status={bt.current_status} />}
                </span>
              </label>

              {checked && line && (
                <div className="bg-surface p-3 border-t border-hairline">
                  <div className="mb-3 flex flex-wrap items-end gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">Loading date (printed on the invoice)</label>
                      <input type="date" value={line.loadingDate} onChange={(e) => updateLine(truckId, 'loadingDate', e.target.value)}
                        className="bg-secondary ring-1 ring-border rounded-lg px-2 py-1.5 text-sm text-foreground" />
                    </div>
                    {invoiceType === 'settlement' && advanceOf(truckId) > 0 && (
                      <p className="text-xs text-muted-foreground pb-2">
                        Advance already invoiced: <span className="text-foreground font-medium">${advanceOf(truckId).toLocaleString()}</span>
                        {(() => {
                          const value = (parseFloat(line.quantity) || 0) * (parseFloat(line.rate) || 0)
                          return value > 0 ? ` (${Math.round((advanceOf(truckId) / value) * 100)}% of $${value.toLocaleString()}) — this invoice is the balance.` : ''
                        })()}
                      </p>
                    )}
                  </div>
                  {invoiceType === 'advance' && (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground mb-2 cursor-pointer">
                      <input type="checkbox" checked={line.isFlatAmount}
                        onChange={(e) => updateLine(truckId, 'isFlatAmount', e.target.checked)} className="cursor-pointer" />
                      Enter a flat agreed amount instead of calculating
                    </label>
                  )}

                  {invoiceType === 'advance' && line.isFlatAmount ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">Flat Amount ($)</label>
                        <input type="number" step="0.01" value={line.flatAmount} onChange={(e) => updateLine(truckId, 'flatAmount', e.target.value)}
                          className="w-full bg-secondary ring-1 ring-border rounded-lg px-2 py-1.5 text-sm text-foreground" />
                      </div>
                      <div className="md:col-span-2 flex items-end">
                        <div className="bg-brand/10 ring-1 ring-brand/20 rounded-lg px-3 py-2 text-sm w-full flex justify-between">
                          <span className="text-brand">Amount</span>
                          <span className="font-semibold text-brand">${computeAmount(truckId).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      {invoiceType === 'standing_time' ? (
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Days</label>
                          <input type="number" value={line.days} onChange={(e) => updateLine(truckId, 'days', e.target.value)}
                            className="w-full bg-secondary ring-1 ring-border rounded-lg px-2 py-1.5 text-sm text-foreground" />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">{typeConfig.quantityLabel}</label>
                          <input type="number" step="0.001" value={line.quantity} onChange={(e) => updateLine(truckId, 'quantity', e.target.value)}
                            className="w-full bg-secondary ring-1 ring-border rounded-lg px-2 py-1.5 text-sm text-foreground" />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1">{typeConfig.rateLabel}</label>
                        <input type="number" step="0.01" value={line.rate} onChange={(e) => updateLine(truckId, 'rate', e.target.value)}
                          className="w-full bg-secondary ring-1 ring-border rounded-lg px-2 py-1.5 text-sm text-foreground" />
                      </div>
                      {invoiceType === 'advance' && (
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">Percentage (%)</label>
                          <input type="number" step="0.01" max="100" value={line.percentage} onChange={(e) => updateLine(truckId, 'percentage', e.target.value)}
                            className="w-full bg-secondary ring-1 ring-border rounded-lg px-2 py-1.5 text-sm text-foreground" />
                        </div>
                      )}
                      <div className="flex items-end">
                        <div className="bg-brand/10 ring-1 ring-brand/20 rounded-lg px-3 py-2 text-sm w-full flex justify-between">
                          <span className="text-brand">Amount</span>
                          <span className="font-semibold text-brand">${computeAmount(truckId).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="bg-surface rounded-lg p-3 mb-6 flex justify-between items-center ring-1 ring-white/5">
        <span className="text-sm font-medium text-muted-foreground">Total Amount</span>
        <span className="text-lg font-semibold text-foreground">$ {total.toLocaleString()}</span>
      </div>

      <Button type="submit" className="w-full" loading={isSubmitting} loadingText="Saving…">
        {isEditMode ? 'Update Invoice' : `Create ${typeConfig.label} Invoice`}
      </Button>
    </form>
  )
}

export default InvoiceForm
