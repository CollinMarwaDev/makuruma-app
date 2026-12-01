import { useState, type FC } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusIcon, TableCellsIcon } from '@heroicons/react/24/outline'
import { Badge } from '~/global/components/badge'
import { Button } from '~/global/components/button'
import { EmptyState } from '~/global/components/empty-state'
import { createTable, type ColumnHeader } from '~/global/components/table'
import { getErrorMessage } from '~/global/utils/r3/utils'
import { toast } from '~/global/utils/toast'
import { StatusBadge } from '~/components/tracking/status-badge'
import { downloadBookingNeedsExcel, type BookingNeeds } from '~/services/trackingService'

type NeedRow = BookingNeeds['all'][number]
export type NeedsDirection = 'go' | 'return'

interface BookingNeedsSectionProps {
  direction: NeedsDirection
  isLoading: boolean
  needs: BookingNeeds
  onOpenLeg: (legId: number) => void
  search: string
}

const NeedsTable = createTable<NeedRow & { id: number }>()

const HEADERS: ColumnHeader[] = [
  { id: 'truck', label: 'Truck' },
  { id: 'why', label: 'Why' },
  { id: 'location', label: 'Current location' },
  { id: 'idle', label: 'Idle' },
  { id: 'leg', label: 'Last / current leg' },
].map((h) => ({ ...h, canSort: false }))

const matches = (term: string, values: (string | null | undefined)[]) => !term || values.some((v) => v?.toLowerCase().includes(term))

const REASON: Record<NeedRow['reason'], { label: string; variant: 'danger' | 'warning' | 'default' }> = {
  never_booked: { label: 'Never booked', variant: 'default' },
  offloaded: { label: 'Offloaded – idle', variant: 'warning' },
  reached_border: { label: 'On the road – reached border', variant: 'danger' },
}

/** Toolbar of the Needs booking tab: one Create booking button and the Excel for the chosen direction (UAT 2 Dec). */
export const BookingNeedsActions: FC<{ count: number; direction: NeedsDirection }> = ({ count, direction }) => {
  const navigate = useNavigate()
  const [downloading, setDownloading] = useState(false)
  const label = direction === 'go' ? 'Go' : 'Return'

  async function download() {
    setDownloading(true)
    try {
      await downloadBookingNeedsExcel(direction)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <Button variant="outline" className="flex items-center gap-2 py-2.5" disabled={count === 0} loading={downloading} loadingText="Preparing…" onClick={() => void download()}>
        <TableCellsIcon className="size-4" /> Download Excel ({count})
      </Button>
      <Button className="flex items-center gap-2 py-2.5" onClick={() => navigate(`/bookings?new=${direction}`)}>
        <PlusIcon strokeWidth={2.5} className="size-4" /> Create {label} booking
      </Button>
    </>
  )
}

/**
 * Tracking › Needs booking (UAT 2 Dec): one list of trucks that need their next booking — idle trucks (offloaded or never
 * booked) and trucks on the road that reached Kasumbalesa/Sakania (Go, no Return) or Nakonde (Return, no next Go).
 * Go and Return are separate because they are booked separately.
 */
export const BookingNeedsSection: FC<BookingNeedsSectionProps> = ({ direction, isLoading, needs, onOpenLeg, search }) => {
  const term = search.trim().toLowerCase()

  if (isLoading) return <NeedsTable.Loading columns={5} rows={6} className="pt-4" />

  const rows = needs.all
    .filter((r) => r.needs === direction)
    .filter((r) => matches(term, [r.truck.reg_no, r.trailer, r.driver, r.location, r.booking_number, r.client]))
    .map((r) => ({ ...r, id: r.truck.id }))

  if (rows.length === 0) {
    return (
      <EmptyState
        className="py-10"
        ignoreParams={['view', 'needs']}
        noDataTitle={`No truck needs a ${direction === 'go' ? 'Go' : 'Return'} booking`}
        noDataText="Idle trucks and trucks that reached the border without their next booking appear here."
        searchNotFoundText="No truck matches your search."
      />
    )
  }

  return (
    <NeedsTable data={rows}>
      <NeedsTable.Header headers={HEADERS} />
      <NeedsTable.Body>
        {(r) => (
          <NeedsTable.Row
            rowId={String(r.id)}
            className={r.leg_id ? 'cursor-pointer hover:bg-primary-50' : undefined}
            onClick={r.leg_id ? () => onOpenLeg(r.leg_id as number) : undefined}
          >
            <NeedsTable.Cell>
              <p className="font-medium">{r.truck.reg_no}</p>
              <p className="text-xs text-muted-foreground">
                {r.trailer ? `${r.trailer} · ` : ''}{r.driver ?? 'no driver'}{r.driver_phone ? ` · ${r.driver_phone}` : ''}
              </p>
            </NeedsTable.Cell>
            <NeedsTable.Cell>
              <Badge hideDotIndicator variant={REASON[r.reason].variant} label={REASON[r.reason].label} />
              <p className="mt-1 text-xs text-muted-foreground">{r.detail}</p>
            </NeedsTable.Cell>
            <NeedsTable.Cell className="text-muted-foreground">{r.location ?? '—'}</NeedsTable.Cell>
            <NeedsTable.Cell className="whitespace-nowrap text-muted-foreground">
              {r.days_idle === null ? 'On the road' : `${r.days_idle} day${r.days_idle === 1 ? '' : 's'}`}
            </NeedsTable.Cell>
            <NeedsTable.Cell className="text-muted-foreground">
              <p>{r.booking_number ?? '—'}</p>
              {(r.client || r.status) && (
                <div className="flex items-center gap-2 text-xs">
                  {r.client && <span>{r.client}</span>}
                  {r.status && <StatusBadge status={r.status} />}
                </div>
              )}
            </NeedsTable.Cell>
          </NeedsTable.Row>
        )}
      </NeedsTable.Body>
    </NeedsTable>
  )
}
