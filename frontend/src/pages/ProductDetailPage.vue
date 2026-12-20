<script setup lang="ts">
import { computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useProductsStore } from '@/stores/products'
import { locale, useI18n } from '@/i18n'

const props = defineProps<{ id: string }>()
const store = useProductsStore()
const { t } = useI18n()
const { status, stockMovements } = storeToRefs(store)

watch(() => props.id, () => store.load(), { immediate: true })

const product = computed(() => store.byId(props.id))

const isLow = computed(() =>
  !!product.value && product.value.stockQuantity <= product.value.lowStockThreshold,
)

const movements = computed(() =>
  stockMovements.value
    .filter((m) => m.productId === props.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(locale.value === 'kh' ? 'km-KH' : 'en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function formatType(type: string) {
  return type.charAt(0) + type.slice(1).toLowerCase().replace(/_/g, ' ')
}
</script>

<template>
  <section style="max-width: 1000px">
    <RouterLink class="btn btn-link p-0 mb-3 text-decoration-none" to="/products">
      ← {{ t('Back to products') }}
    </RouterLink>

    <p v-if="status === 'loading' || status === 'idle'" class="text-muted py-3">{{ t('Loading...') }}</p>
    <div v-else-if="status === 'error'" class="alert alert-danger" role="alert">
      <p class="mb-2">{{ store.error ?? t('Could not load the product.') }}</p>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="store.fetchAll()">{{ t('Try again') }}</button>
    </div>

    <div v-else-if="!product" class="card border-0 shadow-sm p-4">
      <h2 style="font-size: 18px">{{ t('Product not found') }}</h2>
      <p class="text-muted mb-0">{{ t('This product does not exist.') }}</p>
    </div>

    <template v-else>
      <!-- Header -->
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-2 mb-3 mb-md-4">
        <div>
          <h1 class="page-title mb-1" style="color: #172b4d">{{ product.name }}</h1>
          <p class="text-muted mb-0" style="font-size: 13px">SKU {{ product.sku }}</p>
        </div>
        <div class="d-flex gap-2 flex-shrink-0 mt-1 mt-sm-0">
          <span v-if="!product.active" class="badge bg-secondary">{{ t('Inactive') }}</span>
          <span :class="['badge', isLow ? 'bg-danger' : 'bg-success']">
            {{ t(isLow ? 'Low stock' : 'In stock') }}
          </span>
        </div>
      </div>

      <!-- Stat cards -->
      <div class="row g-2 g-md-3 mb-3 mb-md-4">
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body p-3">
              <div class="text-muted mb-1" style="font-size: 11px">{{ t('Current stock') }}</div>
              <strong :class="isLow ? 'text-danger' : 'text-dark'" class="stat-number">
                {{ product.stockQuantity }}
              </strong>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body p-3">
              <div class="text-muted mb-1" style="font-size: 11px">{{ t('Low-stock threshold') }}</div>
              <strong class="text-dark stat-number">{{ product.lowStockThreshold }}</strong>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body p-3">
              <div class="text-muted mb-1" style="font-size: 11px">{{ t('Selling price') }}</div>
              <strong class="text-dark stat-number">${{ product.sellingPrice.toFixed(2) }}</strong>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body p-3">
              <div class="text-muted mb-1" style="font-size: 11px">{{ t('Movements') }}</div>
              <strong class="text-dark stat-number">{{ movements.length }}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Stock history card -->
      <div class="card border-0 shadow-sm">
        <div class="card-body pb-0">
          <div class="d-flex justify-content-between align-items-center mb-3 px-1">
            <h2 class="mb-0" style="font-size: 16px; color: #172b4d">{{ t('Stock history') }}</h2>
            <span class="text-muted" style="font-size: 12px">{{ movements.length }} {{ t('records') }}</span>
          </div>
        </div>

        <p v-if="movements.length === 0" class="text-muted px-4 pb-4">{{ t('No stock movements yet.') }}</p>

        <template v-else>
          <div class="table-responsive d-none d-md-block">
            <table class="table table-striped table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th class="text-uppercase text-muted small">{{ t('Date') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Type') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Change') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Reason') }}</th>
                  <th class="text-uppercase text-muted small d-none d-sm-table-cell">{{ t('By') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in movements" :key="m.id">
                  <td class="text-muted" style="font-size: 12px; white-space: nowrap">{{ formatDate(m.createdAt) }}</td>
                  <td>
                    <span class="badge" style="background: #eef1ff; color: #3f51b5; font-size: 11px">
                      {{ t(formatType(m.movementType)) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="fw-bold"
                      :class="m.quantityChange > 0 ? 'text-success' : 'text-danger'"
                      style="font-size: 13px"
                    >
                      {{ m.quantityChange > 0 ? '+' : '' }}{{ m.quantityChange }}
                    </span>
                  </td>
                  <td style="font-size: 12px">{{ m.reason }}</td>
                  <td class="text-muted d-none d-sm-table-cell text-truncate" style="font-size: 12px; max-width: 120px" :title="m.userId">
                    {{ m.userId }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="d-md-none d-flex flex-column gap-2 p-3 mobile-stock-history-list">
            <article
              v-for="m in movements"
              :key="m.id"
              class="card border rounded-3 p-3"
            >
              <div class="d-flex justify-content-between align-items-center gap-2">
                <span class="badge" style="background: #eef1ff; color: #3f51b5; font-size: 11px">
                  {{ t(formatType(m.movementType)) }}
                </span>
                <strong :class="m.quantityChange > 0 ? 'text-success' : 'text-danger'">
                  {{ m.quantityChange > 0 ? '+' : '' }}{{ m.quantityChange }}
                </strong>
              </div>
              <div class="small text-muted mt-2">{{ formatDate(m.createdAt) }}</div>
              <div class="small mt-1">{{ t('Reason') }}: {{ m.reason || '—' }}</div>
              <div class="small text-muted text-truncate">{{ t('By') }}: {{ m.userId }}</div>
            </article>
          </div>
        </template>
      </div>
    </template>
  </section>
</template>

<style scoped>
.page-title {
  font-size: 22px;
}
.stat-number {
  font-size: 19px;
}
@media (min-width: 768px) {
  .page-title {
    font-size: 26px;
  }
  .stat-number {
    font-size: 24px;
  }
}
th, td {
  padding: 10px;
}
</style>
