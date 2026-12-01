import { useState, type FormEvent } from 'react'
import { Button } from '~/global/components/button'
import { createClient, updateClient } from '../services/clientService'
import type { Client } from '../types/partner'

interface ClientFormProps {
  client?: Client | null
  onSaved: () => void
}

function ClientForm({ client, onSaved }: ClientFormProps) {
  const isEditMode = !!client

  const [companyName, setCompanyName] = useState(client?.company_name ?? '')
  const [shortCode, setShortCode] = useState(client?.short_code ?? '')
  const [email, setEmail] = useState(client?.email ?? '')
  const [phone, setPhone] = useState(client?.phone ?? '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [allowsAdvanceInvoice, setAllowsAdvanceInvoice] = useState(client?.allows_advance_invoice ?? false)
  // UAT 2 Dec: entered once here, printed as Consignee on every invoice of this client.
  const [consigneeName, setConsigneeName] = useState(client?.consignee_name ?? '')
  const [consigneeAddress, setConsigneeAddress] = useState(client?.consignee_address ?? '')
  const [consigneeTin, setConsigneeTin] = useState(client?.consignee_tin ?? '')
  const [consigneeVrn, setConsigneeVrn] = useState(client?.consignee_vrn ?? '')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const payload = {
        company_name: companyName,
        short_code: shortCode.toUpperCase(),
        email,
        phone,
        allows_advance_invoice: allowsAdvanceInvoice,
        consignee_name: consigneeName.trim() || null,
        consignee_address: consigneeAddress.trim() || null,
        consignee_tin: consigneeTin.trim() || null,
        consignee_vrn: consigneeVrn.trim() || null,
      }
      if (isEditMode) {
        await updateClient(client.id, payload)
      } else {
        await createClient(payload)
      }
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save client')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="bg-destructive/10 text-destructive text-sm rounded-lg p-3 mb-4 ring-1 ring-destructive/20">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Company Name</label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            required
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Short Code</label>
          <input
            type="text"
            value={shortCode}
            onChange={(e) => setShortCode(e.target.value.toUpperCase())}
            maxLength={5}
            placeholder="e.g. ALI"
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground uppercase focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <p className="text-xs text-muted-foreground mt-1">Used to generate Booking IDs — must be unique</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Phone (Key Personnel)</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
        <div className="mb-6">
  <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
    <input
      type="checkbox"
      checked={allowsAdvanceInvoice}
      onChange={(e) => setAllowsAdvanceInvoice(e.target.checked)}
      className="cursor-pointer"
    />
    Allow Advance Invoices for this client
  </label>
  <p className="text-xs text-muted-foreground mt-1 ml-6">
    Only clients with this enabled can be issued an Advance-type invoice.
  </p>
</div>
      </div>

      <fieldset className="mb-6 rounded-lg p-3 ring-1 ring-border">
        <legend className="px-1 text-sm font-medium text-foreground">Invoicing address (Consignee)</legend>
        <p className="mb-3 text-xs text-muted-foreground">
          Printed as the Consignee on this client's invoices. The company name above stays as it is for bookings, tracking and expenses.
        </p>
        <div className="space-y-3">
          <div>
            <label htmlFor="client-consignee-name" className="mb-1 block text-xs text-muted-foreground">Consignee name</label>
            <input id="client-consignee-name" type="text" value={consigneeName} onChange={(e) => setConsigneeName(e.target.value)}
              placeholder={companyName ? `e.g. ${companyName} Limited` : 'Full registered name'}
              className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand" />
          </div>
          <div>
            <label htmlFor="client-consignee-address" className="mb-1 block text-xs text-muted-foreground">Address</label>
            <textarea id="client-consignee-address" rows={4} value={consigneeAddress} onChange={(e) => setConsigneeAddress(e.target.value)}
              placeholder={'8th floor, Salamander Tower, Samora Avenue\nP.O.BOX 12348\nDar es Salaam, Tanzania'}
              className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand" />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label htmlFor="client-consignee-tin" className="mb-1 block text-xs text-muted-foreground">TIN</label>
              <input id="client-consignee-tin" type="text" value={consigneeTin} onChange={(e) => setConsigneeTin(e.target.value)}
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>
            <div>
              <label htmlFor="client-consignee-vrn" className="mb-1 block text-xs text-muted-foreground">VRN</label>
              <input id="client-consignee-vrn" type="text" value={consigneeVrn} onChange={(e) => setConsigneeVrn(e.target.value)}
                className="w-full bg-secondary ring-1 ring-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>
          </div>
        </div>
      </fieldset>

      <Button type="submit" className="w-full" loading={isSubmitting} loadingText="Saving…">
        {isEditMode ? 'Update Client' : 'Save Client'}
      </Button>
    </form>
  )
}

export default ClientForm
