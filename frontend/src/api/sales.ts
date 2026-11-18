import { http } from './http'
import type { Sale, CartItem } from '../types'

type SaleRecord = Omit<Sale, 'items' | 'createdBy'> & { createdById: string; items: Sale['items'] }

export const salesApi = {
  list: () => http<SaleRecord[]>('/sales'),
  get: (id: string) => http<SaleRecord>(`/sales/${id}`),
  create: (data: { items: CartItem[] }) =>
    http<SaleRecord>('/sales', { method: 'POST', body: JSON.stringify(data) }),
}
