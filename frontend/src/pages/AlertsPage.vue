<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { productsApi } from '@/api/products'
import { normalizePaginatedResponse } from '@/api/pagination'
import { useProductsStore } from '@/stores/products'
import LowStockTable from '@/components/LowStockTable.vue'
import PaginationControls from '@/components/PaginationControls.vue'
import StockAdjustModal from '@/components/StockAdjustModal.vue'
import type { Product } from '@/types'
import { useI18n } from '@/i18n'

const productsStore = useProductsStore()
const { t } = useI18n()

const lowStockProducts = ref<Product[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const status = ref<'loading' | 'success' | 'error'>('loading')
const loadError = ref<string | null>(null)
let activeRequest = 0

const adjustingProductId = ref<string | null>(null)
const errorMessage = ref<string | null>(null)
const savingStock = ref(false)

async function loadLowStock() {
  const requestId = ++activeRequest
  status.value = 'loading'
  loadError.value = null
  try {
    const response = normalizePaginatedResponse(
      await productsApi.listLowStock({ page: page.value, pageSize }),
      page.value,
      pageSize,
    )
    if (requestId !== activeRequest) return
    lowStockProducts.value = response.items
    total.value = response.total
    page.value = response.page
    status.value = 'success'
  } catch (e) {
    if (requestId !== activeRequest) return
    loadError.value = e instanceof Error ? e.message : t('Something went wrong')
    status.value = 'error'
  }
}

onMounted(() => {
  void loadLowStock()
})

function onPageChange(nextPage: number) {
  page.value = nextPage
  void loadLowStock()
}

const outOfStockProducts = computed(() =>
  lowStockProducts.value.filter((product) => product.stockQuantity === 0),
)

const adjustingProduct = computed(
  () => lowStockProducts.value.find((p) => p.id === adjustingProductId.value) ?? null,
)

function onAdjust(product: Product) {
  errorMessage.value = null
  adjustingProductId.value = product.id
}

async function onSave(payload: { change: number; reason: string }) {
  if (!adjustingProductId.value) return
  const target = adjustingProduct.value
  if (!target) return
  if (!Number.isInteger(payload.change) || payload.change === 0) {
    errorMessage.value = 'Enter a whole number that is not 0.'
    return
  }
  if (!payload.reason.trim()) {
    errorMessage.value = 'A reason is required.'
    return
  }
  if (target.stockQuantity + payload.change < 0) {
    errorMessage.value = `Stock cannot go below 0 (${target.name} has ${target.stockQuantity}).`
    return
  }

  savingStock.value = true
  try {
    const updatedProduct = await productsApi.adjustStock(
      adjustingProductId.value,
      payload.change,
      payload.reason.trim(),
    )
    productsStore.replace(updatedProduct)
    adjustingProductId.value = null
    errorMessage.value = null
    await loadLowStock()
  } catch (e) {
    errorMessage.value = e instanceof Error
      ? `Could not save stock changes: ${e.message}`
      : 'Could not save stock changes.'
  } finally {
    savingStock.value = false
  }
}

function onCancel() {
  adjustingProductId.value = null
  errorMessage.value = null
}
</script>

<template>
  <section style="max-width: 1000px">
    <h1 class="page-title mb-1" style="color: #172b4d">{{ t('Low-stock alerts') }}</h1>
    <p class="text-muted mb-3 mb-md-4 small">
      {{ t('Manage your store with a clear, simple workflow.') }}
    </p>

    <div v-if="status === 'loading'" class="text-muted" role="status">{{ t('Loading alerts...') }}</div>
    <div v-else-if="status === 'error'" class="alert alert-danger" role="alert">
      <p class="mb-2">{{ loadError }}</p>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="loadLowStock">{{ t('Try again') }}</button>
    </div>

    <template v-else>
      <div class="row g-3 mb-3">
        <div class="col-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Low-stock products') }}</span>
              <strong class="d-block fs-3 text-warning">{{ total }}</strong>
            </div>
          </div>
        </div>
        <div class="col-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Out of stock') }}</span>
              <strong class="d-block fs-3 text-danger">{{ outOfStockProducts.length }}</strong>
            </div>
          </div>
        </div>
      </div>

      <p v-if="total > 0" class="alert alert-warning" role="status">
        {{ t('Stock is at or below its low-stock threshold. Adjust stock to keep sales moving.') }}
      </p>
      <div v-if="errorMessage" class="alert alert-danger py-2" role="alert">{{ errorMessage }}</div>

      <div class="card border-0 shadow-sm">
        <div class="card-body pb-0">
          <div class="d-flex justify-content-between align-items-center mb-3 px-1">
            <h2 class="mb-0" style="font-size: 16px; color: #172b4d">{{ t('Low-stock products') }}</h2>
            <span class="text-muted" style="font-size: 12px">{{ t('Sorted by lowest stock') }}</span>
          </div>
        </div>
        <LowStockTable :products="lowStockProducts" @adjust="onAdjust" />
        <PaginationControls
          v-if="total > 0"
          class="p-3"
          :page="page"
          :page-size="pageSize"
          :total="total"
          item-label="products"
          aria-label="Low-stock product pages"
          @update:page="onPageChange"
        />
      </div>

      <StockAdjustModal
        v-if="adjustingProduct"
        :product="adjustingProduct"
        :pending="savingStock"
        :server-error="errorMessage?.includes('Could not save') ? errorMessage : null"
        @save="onSave"
        @cancel="onCancel"
      />
    </template>
  </section>
</template>

<style scoped>
.page-title {
  font-size: 22px;
}
@media (min-width: 768px) {
  .page-title {
    font-size: 26px;
  }
}
</style>
