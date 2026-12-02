import { http } from './http'
import type { User } from '../types'

export type UserSummary = Pick<User, 'id' | 'businessId' | 'name' | 'email' | 'role' | 'active'>

export const usersApi = {
  list: () => http<UserSummary[]>('/users'),
  get: (id: string) => http<UserSummary>(`/users/${id}`),
  createCashier: (data: { name: string; email: string; password: string }) =>
    http<UserSummary>('/users', { method: 'POST', body: JSON.stringify(data) }),
  setActive: (id: string, active: boolean) =>
    http<UserSummary>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) }),
}
