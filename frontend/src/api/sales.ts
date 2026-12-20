import { http } from './http'
import type { PaginatedResponse, PaginationQuery } from './pagination'
import type { Sale, CartItem, PaymentMethod } from '../types'

export interface SaleListQuery extends PaginationQuery {
  status?: 'COMPLETED' | 'VOIDED'
  from?: string
  to?: string
  sortOrder?: 'asc' | 'desc'
}

function queryString(query: SaleListQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params.size ? `?${params}` : ''
}

export const salesApi = {
  list: (query: SaleListQuery = {}) =>
    http<PaginatedResponse<Sale>>(`/sales${queryString(query)}`),
  get: (id: string) => http<Sale>(`/sales/${id}`),
  create: (data: { items: CartItem[]; paymentMethod: PaymentMethod }) =>
    http<Sale>('/sales', { method: 'POST', body: JSON.stringify(data) }),
}
