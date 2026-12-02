import { http } from './http'
import type { SaleItem } from '../types'

export const saleItemsApi = {
  list: () => http<SaleItem[]>('/saleItems'),
  listBySale: (saleId: string) =>
    http<SaleItem[]>(`/saleItems?saleId=${encodeURIComponent(saleId)}`),
}
