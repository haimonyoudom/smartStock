import { defineStore } from 'pinia'
import { ref } from 'vue'
import { salesApi } from '@/api/sales'
import { useAuthStore } from './auth'
import { useProductsStore } from './products'
import type { CartItem, PaymentMethod, Sale } from '@/types'

export type CompleteSaleResult =
  | { ok: true; sale: Sale; warning?: string }
  | { ok: false; error: string }

export const useSalesStore = defineStore('sales', () => {
  const sales = ref<Sale[]>([])
  const productsStore = useProductsStore()
  const auth = useAuthStore()

  async function completeSale(cart: CartItem[], paymentMethod: PaymentMethod): Promise<CompleteSaleResult> {
    if (cart.length === 0) return { ok: false, error: 'The cart is empty.' }
    if (!auth.currentUser) return { ok: false, error: 'Your session has expired. Please sign in again.' }
    for (const item of cart) {
      const product = productsStore.products.find((p) => p.id === item.productId)
      if (!product || !product.active) return { ok: false, error: 'A product in the cart is not available.' }
      if (item.quantity > product.stockQuantity) {
        return { ok: false, error: `Not enough stock: ${product.name} (${product.stockQuantity} left)` }
      }
    }

    try {
      const sale = await salesApi.create({ items: cart, paymentMethod })
      sales.value.unshift(sale)
      await productsStore.fetchAll()
      return {
        ok: true,
        sale,
        ...(productsStore.status === 'error'
          ? { warning: 'The sale was saved, but inventory could not be refreshed.' }
          : {}),
      }
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? `Could not save sale: ${e.message}` : 'Could not save sale.',
      }
    }
  }

  return { sales, completeSale }
})
