import { http } from './http'
import type { PaginatedResponse, PaginationQuery } from './pagination'
import type { Product } from '../types'

export interface ProductListQuery extends PaginationQuery {
  search?: string
  active?: boolean
  lowStock?: boolean
  sortBy?: 'name' | 'sku' | 'sellingPrice' | 'stockQuantity' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

function queryString(query: ProductListQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params.size ? `?${params}` : ''
}

export const productsApi = {
  list: (query: ProductListQuery = {}) =>
    http<PaginatedResponse<Product>>(`/products${queryString(query)}`),
  listLowStock: (query: PaginationQuery = {}) =>
    http<PaginatedResponse<Product>>(`/products/low-stock${queryString(query)}`),
  get: (id: string) => http<Product>(`/products/${id}`),
  create: (data: Omit<Product, 'id'>) =>
    http<Product>('/products', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Product> & { reason?: string }) =>
    http<Product>(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  adjustStock: (id: string, quantityChange: number, reason: string) =>
    http<Product>(`/products/${id}/adjust-stock`, {
      method: 'POST',
      body: JSON.stringify({ quantityChange, reason }),
    }),
}