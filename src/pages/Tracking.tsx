import { useEffect, useState } from 'react'
import { ArrowUpTrayIcon, Cog6ToothIcon, TableCellsIcon } from '@heroicons/react/24/outline'
import type { TrackingLeg } from '~/types/tracking'
import { downloadTrackingReport, fetchBookingNeeds, fetchTrackingLegs, type BookingNeeds } from '~/services/trackingService'
import { TrackingExcelDialog } from '~/components/tracking/tracking-excel-dialog'
import { useTrackingStatuses } from '~/components/tracking/use-tracking-statuses'
import { isNeedsView } from '~/components/tracking/use-tracking-list'
import { useAuth } from '~/hooks/useAuth'
import { TrackingLegForm } from '~/components/tracking/tracking-leg-form'
import { TrackingImportModal } from '~/components/tracking/tracking-import-modal'
import { TrackingTableSection } from '~/components/tracking/tracking-table-section'
import { useTrackingList } from '~/components/tracking/use-tracking-list'
import { Button, ButtonLink } from '~/global/components/button'
import { ErrorFallback, GeneralErrorBoundary } from '~/global/components/error-boundary'
import PageHeader from '~/global/components/page-header'
import { SlideOver } from '~/global/components/slider-over/slide-over'
import { useSearchParamsState } from '~/global/utils/r3/hooks'
import { getErrorMessage } from '~/global/utils/r3/utils'
import { toast } from '~/global/utils/toast'

function Tracking() {
  const { user } = useAuth()
  const [legs, setLegs] = useState<TrackingLeg[]>([])
  const [needs, setNeeds] = useState<BookingNeeds>({ all: [], unbooked: [], urgent: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [reloadTrigger, setReloadTrigger] = useState(0)
  const [isExcelOpen, setIsExcelOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  /** The open leg lives in the URL (`?leg=`) so a tracking detail can be linked and survives a refresh. */
  const [params, setParams] = useSearchParamsState<{ leg?: string }>()
  const openLegId = params.leg ? Number(params.leg) : null
  const { filtered, filters, offloadedLegs, view } = useTrackingList(legs)
  const { statusLabel } = useTrackingStatuses()

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchTrackingLegs('all'), fetchBookingNeeds()])
      .then(([data, bookingNeeds]) => {
        if (cancelled) return
        setLegs(data)
        setNeeds(bookingNeeds)
        setError(null)
      })
      .catch((err: unknown) => !cancelled && setError(err))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [reloadTrigger])

  const refresh = () => setReloadTrigger((prev) => prev + 1)
  const openLeg = (leg: TrackingLeg | null) => setParams({ leg: leg ? String(leg.id) : undefined })

  async function handleDownload(leg: TrackingLeg) {
    try {
      await downloadTrackingReport(leg)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }


  return (
    <div className="min-h-screen space-y-6 bg-background p-4 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title="Tracking"
          subtitle="Status, border route, checkpoints and POD for every Go and Return leg."
          titleClassName="font-semibold tracking-tight text-foreground"
          subTitleClassName="text-muted-foreground"
        />
        <div className="flex flex-wrap gap-2">
          {user?.role?.slug === 'admin' && (
            <ButtonLink to="/tracking/statuses" variant="text" className="px-4">
              <Cog6ToothIcon className="size-4" /> Manage statuses
            </ButtonLink>
          )}
          {!isNeedsView(view) && (
            <Button variant="outline" onClick={() => setIsExcelOpen(true)} className="px-4">
              <TableCellsIcon className="size-4" /> Download Excel ({filtered.length})
            </Button>
          )}
          <Button variant="outline" onClick={() => setIsImportOpen(true)} className="px-4">
            <ArrowUpTrayIcon className="size-4" /> Upload Excel
          </Button>
        </div>
      </div>

      <p className="-mt-3 text-xs text-muted-foreground">
        Bulk update: <strong className="text-foreground">Download Excel</strong> (the trucks on this tab and filters) → edit status, location and
        dates in Excel → <strong className="text-foreground">Upload Excel</strong> → check the preview → save. Blank cells are left as they are.
      </p>

      {error && !loading ? (
        <ErrorFallback error={error} ctaLabel="Try again" ctaLink="/tracking" />
      ) : (
        <GeneralErrorBoundary>
          <TrackingTableSection
            legs={legs}
            needs={needs}
            isLoading={loading}
            onOpen={openLeg}
            onOpenLeg={(legId) => setParams({ leg: String(legId) })}
            onDownload={handleDownload}
          />
        </GeneralErrorBoundary>
      )}

      <TrackingImportModal open={isImportOpen} onClose={() => setIsImportOpen(false)} onImported={refresh} />
      <TrackingExcelDialog
        key={isExcelOpen ? 'open' : 'closed'}
        open={isExcelOpen}
        onClose={() => setIsExcelOpen(false)}
        legs={filtered}
        offloadedLegs={offloadedLegs}
        filters={filters}
        statusLabel={statusLabel}
        view={view}
      />

      <SlideOver open={openLegId !== null} onClose={() => openLeg(null)}>
        <SlideOver.Panel size="3xl" className="max-w-[calc(100vw-2.5rem)]">
          <SlideOver.Header title="Update tracking" />
          <SlideOver.Content className="space-y-4">
            <GeneralErrorBoundary>
              {openLegId !== null && <TrackingLegForm key={openLegId} legId={openLegId} onChanged={refresh} />}
            </GeneralErrorBoundary>
          </SlideOver.Content>
        </SlideOver.Panel>
      </SlideOver>
    </div>
  )
}

export default Tracking
