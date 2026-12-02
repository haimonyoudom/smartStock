import { http } from './http'
import type { Sale, CartItem } from '../types'

export const salesApi = {
  list: () => http<Sale[]>('/sales'),
  get: (id: string) => http<Sale>(`/sales/${id}`),
  create: (data: { items: CartItem[] }) =>
    http<Sale>('/sales', { method: 'POST', body: JSON.stringify(data) }),
}
