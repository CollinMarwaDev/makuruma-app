import { useState, type FC } from 'react'
import type { Vendor } from '~/types/partner'
import { mergeVendor } from '~/services/vendorService'
import { FormModal } from '~/components/common/form-modal'
import { Button } from '~/global/components/button'
import { getErrorMessage } from '~/global/utils/r3/utils'
import { toast } from '~/global/utils/toast'

interface VendorMergeDialogProps {
  onClose: () => void
  onMerged: () => void
  vendor: Vendor | null
  vendors: Vendor[]
}

/** Guess the station from the duplicate's name: "Mabena Tunduma" merged into "Mabena" → "Tunduma". */
function guessLocation(duplicate: Vendor, target: Vendor | undefined): string {
  if (duplicate.location) return duplicate.location
  const name = duplicate.company_name.trim()
  if (target && name.toLowerCase().startsWith(target.company_name.trim().toLowerCase())) {
    return name.slice(target.company_name.trim().length).trim() || name
  }
  return name
}

/**
 * UAT 2 Dec: vendors registered once per station become one vendor with locations. The duplicate's fuel orders,
 * payments and ledger move to the chosen vendor under the new location, and the duplicate is removed.
 */
export const VendorMergeDialog: FC<VendorMergeDialogProps> = ({ onClose, onMerged, vendor, vendors }) => {
  const [targetId, setTargetId] = useState('')
  const [locationName, setLocationName] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const target = vendors.find((v) => String(v.id) === targetId)
  const shownLocation = touched || !vendor ? locationName : guessLocation(vendor, target)

  async function merge() {
    if (!vendor || !target || !shownLocation.trim()) return
    setBusy(true)
    try {
      await mergeVendor(vendor.id, target.id, shownLocation.trim())
      toast.success(`${vendor.company_name} is now ${target.company_name} – ${shownLocation.trim()}`)
      onMerged()
      onClose()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormModal open={!!vendor} onClose={onClose} title={vendor ? `Merge ${vendor.company_name}` : ''}>
      <p className="mb-4 text-sm text-muted-foreground">
        Use this when the same vendor was registered once per station. Its fuel orders and payments move to the vendor you choose, under the location below, and this entry is removed.
      </p>
      <div className="mb-3">
        <label htmlFor="merge-target" className="mb-1 block text-sm font-medium text-foreground">Merge into</label>
        <select id="merge-target" value={targetId} onChange={(e) => setTargetId(e.target.value)}
          className="w-full rounded-lg bg-secondary px-3 py-2 text-sm text-foreground ring-1 ring-border">
          <option value="">— Select vendor —</option>
          {vendors.filter((v) => v.id !== vendor?.id && v.vendor_type === vendor?.vendor_type).map((v) => (
            <option key={v.id} value={v.id}>{v.company_name}</option>
          ))}
        </select>
      </div>
      <div className="mb-5">
        <label htmlFor="merge-location" className="mb-1 block text-sm font-medium text-foreground">As location</label>
        <input id="merge-location" value={shownLocation} onChange={(e) => { setTouched(true); setLocationName(e.target.value) }}
          placeholder="e.g. Tunduma" className="w-full rounded-lg bg-secondary px-3 py-2 text-sm text-foreground ring-1 ring-border" />
        {target && shownLocation.trim() && (
          <p className="mt-1 text-xs text-muted-foreground">Fuel orders will print "MAFUTA {target.company_name} {shownLocation.trim()}".</p>
        )}
      </div>
      <Button className="w-full" disabled={!target || !shownLocation.trim()} loading={busy} loadingText="Merging…" onClick={() => void merge()}>
        Merge vendor
      </Button>
    </FormModal>
  )
}
