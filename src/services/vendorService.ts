import type { Vendor } from '../types/partner'
import { apiClient } from './apiClient'

export interface VendorFormData {
  company_name: string
  vendor_type: string
  payment_mode: 'on_spot' | 'bill'
  phone: string
  /** UAT 2 Dec: the vendor's stations; existing ones keep their id. */
  locations: { id?: number; name: string }[]
}

export async function fetchVendors(): Promise<Vendor[]> {
  return apiClient('/vendors')
}

export async function createVendor(data: VendorFormData): Promise<Vendor> {
  return apiClient('/vendors', { method: 'POST', body: JSON.stringify(data) })
}

export async function updateVendor(id: number, data: Partial<VendorFormData>): Promise<Vendor> {
  return apiClient(`/vendors/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

/** UAT 2 Dec: the duplicate vendor becomes a location of `intoVendorId`; its orders and payments move with it. */
export async function mergeVendor(id: number, intoVendorId: number, locationName: string): Promise<Vendor> {
  return apiClient(`/vendors/${id}/merge`, { method: 'POST', body: JSON.stringify({ into_vendor_id: intoVendorId, location_name: locationName }) })
}

export async function deleteVendor(id: number): Promise<void> {
  return apiClient(`/vendors/${id}`, { method: 'DELETE' })
}
