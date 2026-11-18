import { defineStore } from 'pinia'
import { ref } from 'vue'
import { sales as sampleSales } from '@/data'
import { salesApi } from '@/api/sales'
import { useAuthStore } from './auth'
import { useProductsStore } from './products'
import type { CartItem, Sale } from '@/types'

export type CompleteSaleResult = { ok: true; sale: Sale } | { ok: false; error: string }

export const useSalesStore = defineStore('sales', () => {
  const sales = ref<Sale[]>([...sampleSales])
  const productsStore = useProductsStore()
  const auth = useAuthStore()

  // All or nothing: check everything first, change data only if every line is valid.
  async function completeSale(cart: CartItem[]): Promise<CompleteSaleResult> {
    if (cart.length === 0) return { ok: false, error: 'The cart is empty.' }
    if (!auth.currentUser) return { ok: false, error: 'Your session has expired. Please sign in again.' }
    for (const item of cart) {
      const product = productsStore.products.find((p) => p.id === item.productId)
      if (!product || !product.active) return { ok: false, error: 'A product in the cart is not available.' }
      if (item.quantity > product.stockQuantity) {
        return { ok: false, error: `Not enough stock: ${product.name} (${product.stockQuantity} left)` }
      }
    }

    // The API validates, prices, and commits the sale and stock movements atomically.
    try {
      const saved = await salesApi.create({ items: cart })
      const sale: Sale = {
        id: saved.id,
        saleDate: saved.saleDate,
        totalAmount: saved.totalAmount,
        createdBy: saved.createdById,
        items: saved.items,
      }

      for (const item of cart) {
        const product = productsStore.products.find((entry) => entry.id === item.productId)
        if (product) product.stockQuantity -= item.quantity
      }
      sales.value.unshift(sale)
      return { ok: true, sale }
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? `Could not save sale: ${e.message}` : 'Could not save sale.',
      }
    }
  }

  return { sales, completeSale }
})
