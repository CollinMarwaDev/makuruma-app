export interface Client {
  id: number
  company_name: string
  short_code: string | null
  email: string | null
  phone: string | null
  allows_advance_invoice: boolean
  /** "Invoicing address (Consignee)", printed on the client's invoices (UAT 2 Dec). */
  consignee_name?: string | null
  consignee_address?: string | null
  consignee_tin?: string | null
  consignee_vrn?: string | null
}

export interface Vendor {
  id: number
  company_name: string
  /** Slug of a vendor type from the managed list, e.g. 'fuel'. */
  vendor_type: string
  /** Default for its fuel orders: paid on the spot or billed later. */
  payment_mode: 'on_spot' | 'bill'
  phone: string | null
  /** First location (older screens); the full list is `locations`. */
  location: string | null
  /** UAT 2 Dec: one vendor, many stations (e.g. Mabena: Kibaha, Tunduma). */
  locations?: VendorLocation[]
}

export interface VendorLocation {
  id: number
  name: string
}
