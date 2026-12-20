import { http } from './http'
import type { PaginatedResponse, PaginationQuery } from './pagination'
import type { User } from '../types'

export type UserSummary = Pick<User, 'id' | 'name' | 'email' | 'role' | 'active'>

export interface UserListQuery extends PaginationQuery {
  search?: string
  role?: 'OWNER' | 'CASHIER'
  active?: boolean
  sortBy?: 'name' | 'email' | 'createdAt' | 'role'
  sortOrder?: 'asc' | 'desc'
}

function queryString(query: UserListQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params.size ? `?${params}` : ''
}

export const usersApi = {
  list: (query: UserListQuery = {}) =>
    http<PaginatedResponse<UserSummary>>(`/users${queryString(query)}`),
  get: (id: string) => http<UserSummary>(`/users/${id}`),
  createCashier: (data: { name: string; email: string; password: string }) =>
    http<UserSummary>('/users', { method: 'POST', body: JSON.stringify(data) }),
  setActive: (id: string, active: boolean) =>
    http<UserSummary>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) }),
}
