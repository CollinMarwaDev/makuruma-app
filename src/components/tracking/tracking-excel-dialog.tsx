import { useState, type FC } from 'react'
import { BORDER_ROUTE_LABELS, type TrackingLeg } from '~/types/tracking'
import { downloadTrackingExcel } from '~/services/trackingService'
import { FormModal } from '~/components/common/form-modal'
import { Button } from '~/global/components/button'
import { getErrorMessage } from '~/global/utils/r3/utils'
import { toast } from '~/global/utils/toast'
import type { TrackingView } from '~/components/tracking/use-tracking-list'

interface TrackingExcelDialogProps {
  filters: { client?: string; route?: string; status?: string }
  legs: TrackingLeg[]
  offloadedLegs: TrackingLeg[]
  onClose: () => void
  open: boolean
  statusLabel: (key: string) => string
  view: TrackingView
}

const PERIODS = [
  { days: 7, label: 'Last 7 days' },
  { days: 14, label: 'Last 14 days' },
  { days: 30, label: 'Last month' },
  { days: 60, label: 'Last 2 months' },
]

const VIEW_WORD: Partial<Record<TrackingView, string>> = { go: 'Going', offloaded: 'Offloaded', return: 'Return' }

/** "Makuruma - Politra - Kasumbalesa - Clearing Tracking": the name says which filters made the file (UAT 2 Dec). */
function trackingTitle(view: TrackingView, filters: TrackingExcelDialogProps['filters'], statusLabel: (key: string) => string, withOffloaded: boolean) {
  const parts = [
    filters.client,
    filters.route ? BORDER_ROUTE_LABELS[filters.route as keyof typeof BORDER_ROUTE_LABELS] ?? filters.route : undefined,
    filters.status ? statusLabel(filters.status) : VIEW_WORD[view],
  ].filter(Boolean)
  return ['Makuruma', ...parts].join(' - ') + ' Tracking' + (withOffloaded && view !== 'offloaded' ? ' incl offloaded' : '')
}

/**
 * Download Excel for the trucks on screen. UAT 2 Dec: offloaded trucks leave the Active list a day after offloading, so
 * after a weekend or holiday the user can add the trucks offloaded in a chosen period (same client / route filters).
 */
export const TrackingExcelDialog: FC<TrackingExcelDialogProps> = ({ filters, legs, offloadedLegs, onClose, open, statusLabel, view }) => {
  const [includeOffloaded, setIncludeOffloaded] = useState(false)
  const [days, setDays] = useState(7)
  // Taken once when the dialog opens (it remounts each time), so the period is stable while it is open.
  const [today] = useState(() => new Date())
  const [busy, setBusy] = useState(false)
  const canAddOffloaded = view !== 'offloaded' && !filters.status

  const since = new Date(today.getTime() - days * 86_400_000).toISOString().slice(0, 10)
  const extra = canAddOffloaded && includeOffloaded
    ? offloadedLegs.filter((leg) => {
        const offloaded = (leg.offloading_date ?? leg.completed_at ?? '').slice(0, 10)
        if (!offloaded || offloaded < since) return false
        if (filters.client && leg.booking.client?.company_name !== filters.client) return false
        if (filters.route && leg.route !== filters.route) return false
        if ((view === 'go' || view === 'return') && leg.booking.direction !== view) return false
        return !legs.some((l) => l.id === leg.id)
      })
    : []
  const ids = [...legs.map((l) => l.id), ...extra.map((l) => l.id)]
  const title = trackingTitle(view, filters, statusLabel, extra.length > 0)

  async function download() {
    setBusy(true)
    try {
      await downloadTrackingExcel(ids, title)
      onClose()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormModal open={open} onClose={onClose} title="Download tracking Excel">
      <p className="mb-3 text-sm text-muted-foreground">
        {legs.length} truck{legs.length === 1 ? '' : 's'} on this tab and filters.
      </p>
      {canAddOffloaded && (
        <div className="mb-4 space-y-2 rounded-lg bg-surface p-3 ring-1 ring-border">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={includeOffloaded} onChange={(e) => setIncludeOffloaded(e.target.checked)} className="cursor-pointer" />
            Also include trucks already offloaded
          </label>
          {includeOffloaded && (
            <div className="flex flex-wrap items-center gap-2 pl-6">
              <label htmlFor="tracking-offloaded-period" className="text-xs text-muted-foreground">Offloaded in the</label>
              <select id="tracking-offloaded-period" value={days} onChange={(e) => setDays(Number(e.target.value))}
                className="rounded-lg bg-secondary px-2 py-1.5 text-sm text-foreground ring-1 ring-border">
                {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label.toLowerCase()}</option>)}
              </select>
              <span className="text-xs text-muted-foreground">→ {extra.length} more truck{extra.length === 1 ? '' : 's'}</span>
            </div>
          )}
        </div>
      )}
      <p className="mb-4 text-xs text-muted-foreground">
        File name: <span className="font-medium text-foreground">{title.toUpperCase()} {today.toLocaleDateString('en-GB').replaceAll('/', '.')}.xlsx</span>
      </p>
      <Button className="w-full" disabled={ids.length === 0} loading={busy} loadingText="Preparing…" onClick={() => void download()}>
        Download Excel ({ids.length})
      </Button>
    </FormModal>
  )
}
