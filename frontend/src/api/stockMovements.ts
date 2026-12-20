import { http } from './http'
import type { PaginatedResponse, PaginationQuery } from './pagination'
import type { StockMovement } from '../types'

export interface StockMovementListQuery extends PaginationQuery {
  productId?: string
  sortOrder?: 'asc' | 'desc'
}

function queryString(query: StockMovementListQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params.size ? `?${params}` : ''
}

export const stockMovementsApi = {
  list: (query: StockMovementListQuery = {}) =>
    http<PaginatedResponse<StockMovement>>(`/stockMovements${queryString(query)}`),
  listByProduct: (productId: string, query: Omit<StockMovementListQuery, 'productId'> = {}) =>
    http<PaginatedResponse<StockMovement>>(
      `/stockMovements${queryString({ ...query, productId })}`,
    ),
}
