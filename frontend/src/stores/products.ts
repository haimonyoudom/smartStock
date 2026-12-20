import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { productsApi } from '@/api/products'
import { stockMovementsApi } from '@/api/stockMovements'
import { fetchAllPages } from '@/api/pagination'
import type { Product, StockMovement } from '@/types'

export type AdjustResult = { ok: true; warning?: string } | { ok: false; error: string }

export const useProductsStore = defineStore('products', () => {
  const products = ref<Product[]>([])
  const stockMovements = ref<StockMovement[]>([])
  const status = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
  const error = ref<string | null>(null)

  const byId = computed(() => (id: string) => products.value.find((p) => p.id === id))

  const lowStock = computed(() =>
    products.value.filter((p) => p.active && p.stockQuantity <= p.lowStockThreshold),
  )

  async function fetchAll() {
    status.value = 'loading'
    error.value = null
    try {
      const [productList, movementList] = await Promise.all([
        fetchAllPages((query) => productsApi.list(query)),
        fetchAllPages((query) => stockMovementsApi.list(query)),
      ])
      products.value = productList
      stockMovements.value = movementList
      status.value = 'success'
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong'
      status.value = 'error'
    }
  }

  function replace(product: Product) {
    const i = products.value.findIndex((p) => p.id === product.id)
    if (i === -1) products.value.push(product)
    else products.value[i] = product
  }

  async function refreshMovements() {
    stockMovements.value = await fetchAllPages((query) => stockMovementsApi.list(query))
  }

  async function adjustStock(productId: string, change: number, reason: string): Promise<AdjustResult> {
    const product = products.value.find((p) => p.id === productId)
    if (!product) return { ok: false, error: 'Product not found.' }
    if (!Number.isInteger(change) || change === 0) return { ok: false, error: 'Enter a whole number that is not 0.' }
    if (!reason.trim()) return { ok: false, error: 'A reason is required.' }
    if (product.stockQuantity + change < 0) {
      return { ok: false, error: `Stock cannot go below 0 (${product.name} has ${product.stockQuantity}).` }
    }

    try {
      const updatedProduct = await productsApi.adjustStock(productId, change, reason.trim())
      replace(updatedProduct)
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? `Could not save stock changes: ${e.message}` : 'Could not save stock changes.',
      }
    }

    try {
      stockMovements.value = await fetchAllPages((query) => stockMovementsApi.list(query))
      return { ok: true }
    } catch (e) {
      return {
        ok: true,
        warning: e instanceof Error
          ? `Stock was updated, but movement history could not be refreshed: ${e.message}`
          : 'Stock was updated, but movement history could not be refreshed.',
      }
    }
  }
  async function load() {
  if (status.value === 'idle' || status.value === 'error') await fetchAll()
}
  return { products, stockMovements, status, error, byId, lowStock, fetchAll, replace, refreshMovements, adjustStock,load }
})