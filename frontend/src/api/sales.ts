import { http } from './http'
import type { Sale, CartItem, PaymentMethod } from '../types'

export const salesApi = {
  list: () => http<Sale[]>('/sales'),
  get: (id: string) => http<Sale>(`/sales/${id}`),
  create: (data: { items: CartItem[]; paymentMethod: PaymentMethod }) =>
    http<Sale>('/sales', { method: 'POST', body: JSON.stringify(data) }),
}
