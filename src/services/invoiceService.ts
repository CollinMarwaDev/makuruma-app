import type { Invoice, InvoiceType, EligibleInvoiceTruck } from '../types/invoice'
import { apiClient } from './apiClient'

import { API_BASE_URL } from './apiClient'

export interface InvoiceLineInput {
  booking_truck_id: string
  quantity?: string
  rate?: string
  percentage?: string
  is_flat_amount?: boolean
  flat_amount?: string
  days?: string
  loading_date?: string | null
}

export interface CreateInvoiceData {
  invoice_type: InvoiceType
  booking_id: string
  invoice_date: string
  exchange_rate: string
  consignee_name?: string | null
  consignee_address?: string | null
  consignee_tin?: string | null
  consignee_vrn?: string | null
  remarks?: string | null
  deal_no?: string
  bivac_no?: string
  mode_of_payment?: string
  delivery_note_no?: string
  delivery_note_date?: string
  supplier_ref?: string
  other_ref?: string
  loading_con_no?: string
  settlement_no?: string
  dispatched_through?: string
  destination?: string
  terms_of_delivery?: string
  lines: InvoiceLineInput[]
}

export async function fetchInvoices(filters?: { booking_number?: string }): Promise<Invoice[]> {
  const params = new URLSearchParams()
  if (filters?.booking_number) params.set('booking_number', filters.booking_number)
  const query = params.toString()
  return apiClient(`/invoices${query ? `?${query}` : ''}`)
}

/** One invoice with its lines and the booking's trucks not yet on an invoice of this type. */
export async function fetchInvoice(id: number): Promise<Invoice> {
  return apiClient(`/invoices/${id}`)
}

export async function markInvoicePaid(id: number): Promise<Invoice> {
  return apiClient(`/invoices/${id}/mark-paid`, { method: 'POST' })
}

export async function fetchEligibleInvoiceTrucks(bookingId: string, invoiceType: InvoiceType): Promise<EligibleInvoiceTruck[]> {
  return apiClient(`/invoices/eligible-trucks?booking_id=${bookingId}&invoice_type=${invoiceType}`)
}

export async function createInvoice(data: CreateInvoiceData): Promise<Invoice> {
  return apiClient('/invoices', { method: 'POST', body: JSON.stringify(data) })
}

export async function deleteInvoice(id: number): Promise<void> {
  return apiClient(`/invoices/${id}`, { method: 'DELETE' })
}

export async function updateInvoice(id: number, data: Omit<CreateInvoiceData, 'invoice_type' | 'booking_id'>): Promise<Invoice> {
  return apiClient(`/invoices/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

export async function downloadInvoice(invoice: Invoice): Promise<void> {
  const token = localStorage.getItem('auth_token')

  const response = await fetch(`${API_BASE_URL}/invoices/${invoice.id}/download`, {
    headers: {
      Accept: 'application/pdf',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!response.ok) throw new Error('Failed to download invoice')

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `invoice-${invoice.invoice_number}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
