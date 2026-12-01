import type { Client } from '../types/partner'
import { apiClient } from './apiClient'

export interface ClientFormData {
  company_name: string
  email: string
  phone: string
  short_code?: string
  allows_advance_invoice?: boolean
  consignee_name?: string | null
  consignee_address?: string | null
  consignee_tin?: string | null
  consignee_vrn?: string | null
}

export async function fetchClients(): Promise<Client[]> {
  return apiClient('/clients')
}

export async function createClient(data: ClientFormData): Promise<Client> {
  return apiClient('/clients', { method: 'POST', body: JSON.stringify(data) })
}

export async function updateClient(id: number, data: Partial<ClientFormData>): Promise<Client> {
  return apiClient(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

export async function deleteClient(id: number): Promise<void> {
  return apiClient(`/clients/${id}`, { method: 'DELETE' })
}
