import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '~/global/components/button'
import { createVendor, updateVendor } from '../services/vendorService'
import type { Vendor } from '../types/partner'
import { useVendorTypes } from '~/components/vendors/use-vendor-types'

interface VendorFormProps {
  vendor?: Vendor | null
  onSaved: () => void
}

function VendorForm({ vendor, onSaved }: VendorFormProps) {
  const isEditMode = !!vendor

  const [companyName, setCompanyName] = useState(vendor?.company_name ?? '')
  const { types } = useVendorTypes()
  const [vendorType, setVendorType] = useState(vendor?.vendor_type ?? 'fuel')
  const [paymentMode, setPaymentMode] = useState<'on_spot' | 'bill'>(vendor?.payment_mode ?? 'bill')
  const [phone, setPhone] = useState(vendor?.phone ?? '')
  /** UAT 2 Dec: one vendor, many stations (e.g. Mabena: Kibaha, Tunduma). */
  const [locations, setLocations] = useState<{ id?: number; key: string; name: string }[]>(() => {
    const saved = vendor?.locations?.length ? vendor.locations : vendor?.location ? [{ id: undefined, name: vendor.location }] : []
    return saved.length ? saved.map((l) => ({ id: l.id, key: crypto.randomUUID(), name: l.name })) : [{ key: crypto.randomUUID(), name: '' }]
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const named = locations.map((l) => ({ id: l.id, name: l.name.trim() })).filter((l) => l.name)
      if (new Set(named.map((l) => l.name.toLowerCase())).size !== named.length) throw new Error('Each location must have a different name.')
      const payload = { company_name: companyName, locations: named, payment_mode: paymentMode, phone, vendor_type: vendorType }
      if (isEditMode) {
        await updateVendor(vendor.id, payload)
      } else {
        await createVendor(payload)
      }
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save vendor')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="bg-destructive/10 text-destructive text-sm rounded-lg p-3 mb-4 ring-1 ring-destructive/20">{error}</div>
      )}

      <div className="mb-4">
        <label className="block text-sm font-medium text-foreground mb-1">Company Name</label>
        <input
          type="text"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          required
          className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Vendor Type</label>
          <select
            value={vendorType}
            onChange={(e) => setVendorType(e.target.value)}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
          >
            {types
              .filter((t) => t.is_active || t.slug === vendorType)
              .map((t) => (
                <option key={t.id} value={t.slug}>{t.name}</option>
              ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Phone Number</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
      </div>

      <div className="mb-4">
        <label htmlFor="vendor-payment-mode" className="block text-sm font-medium text-foreground mb-1">Usual payment</label>
        <select
          id="vendor-payment-mode"
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value as 'on_spot' | 'bill')}
          className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
        >
          <option value="bill">Bill-based — pay later, price filled in when accounts are done</option>
          <option value="on_spot">On the spot — paid in cash, price known</option>
        </select>
        <p className="mt-1 text-xs text-muted-foreground">Prefills the payment on new fuel orders for this vendor.</p>
      </div>

      <fieldset className="mb-6">
        <legend className="block text-sm font-medium text-foreground mb-1">Locations (stations)</legend>
        <p className="mb-2 text-xs text-muted-foreground">
          Register the vendor once and add each place it serves trucks. Fuel orders pick the location; it prints in the heading, e.g. "MAFUTA Mabena Kibaha".
        </p>
        <div className="space-y-2">
          {locations.map((l, i) => (
            <div key={l.key} className="flex items-center gap-2">
              <input
                aria-label={`Location ${i + 1}`}
                type="text"
                value={l.name}
                onChange={(e) => setLocations((prev) => prev.map((x) => (x.key === l.key ? { ...x, name: e.target.value } : x)))}
                placeholder="e.g. Kibaha, Tunduma"
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand"
              />
              {locations.length > 1 && (
                <button type="button" aria-label={`Remove location ${l.name || i + 1}`} onClick={() => setLocations((prev) => prev.filter((x) => x.key !== l.key))}
                  className="rounded-lg p-2 text-muted-foreground hover:bg-status-red-bg hover:text-status-red-pc">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setLocations((prev) => [...prev, { key: crypto.randomUUID(), name: '' }])}
          className="mt-2 flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <Plus size={12} /> Add location
        </button>
      </fieldset>

      <Button type="submit" className="w-full" loading={isSubmitting} loadingText="Saving…">
        {isEditMode ? 'Update Vendor' : 'Save Vendor'}
      </Button>
    </form>
  )
}

export default VendorForm
