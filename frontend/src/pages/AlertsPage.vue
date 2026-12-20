<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useProductsStore } from '@/stores/products'
import LowStockTable from '@/components/LowStockTable.vue'
import StockAdjustModal from '@/components/StockAdjustModal.vue'
import type { Product } from '@/types'
import { useI18n } from '@/i18n'

const productsStore = useProductsStore()
const { t } = useI18n()
const { status: productsStatus, error: productsError } = storeToRefs(productsStore)

const adjustingProductId = ref<string | null>(null)
const errorMessage = ref<string | null>(null)
const savingStock = ref(false)

onMounted(() => productsStore.fetchAll())

// A product is in the list while stock <= threshold, and leaves it automatically.
const lowStockProducts = computed(() =>
  productsStore.products.filter((p) => p.active && p.stockQuantity <= p.lowStockThreshold),
)
const outOfStockProducts = computed(() =>
  lowStockProducts.value.filter((product) => product.stockQuantity === 0),
)

const adjustingProduct = computed(
  () => productsStore.products.find((p) => p.id === adjustingProductId.value) ?? null,
)

function onAdjust(product: Product) {
  errorMessage.value = null
  adjustingProductId.value = product.id
}

async function onSave(payload: { change: number; reason: string }) {
  if (!adjustingProductId.value) return
  savingStock.value = true
  try {
    const result = await productsStore.adjustStock(adjustingProductId.value, payload.change, payload.reason)
    if (result.ok) {
      adjustingProductId.value = null
      errorMessage.value = result.warning ?? t('Stock adjustment saved.')
    } else {
      errorMessage.value = result.error
    }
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

    <div v-if="productsStatus === 'loading'" class="text-muted" role="status">{{ t('Loading alerts...') }}</div>
    <div v-else-if="productsStatus === 'error'" class="alert alert-danger" role="alert">
      <p class="mb-2">{{ productsError }}</p>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="productsStore.fetchAll()">{{ t('Try again') }}</button>
    </div>

    <template v-else>
      <div class="row g-3 mb-3">
        <div class="col-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Low-stock products') }}</span>
              <strong class="d-block fs-3 text-warning">{{ lowStockProducts.length }}</strong>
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

      <p v-if="lowStockProducts.length > 0" class="alert alert-warning" role="status">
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
