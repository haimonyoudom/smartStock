<script setup lang="ts">
import type { Product } from '@/types'
import ProductRow from './ProductRow.vue'
import LowStockBadge from './LowStockBadge.vue'
import { useI18n } from '@/i18n'

const props = defineProps<{ products: Product[]; canManage: boolean }>()
const { t } = useI18n()
const emit = defineEmits<{ edit: [product: Product]; adjust: [product: Product]; history: [product: Product] }>()
</script>

<template>
  <div class="table-responsive d-none d-md-block">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th class="text-uppercase text-muted small">{{ t('Product') }}</th>
          <th class="text-uppercase text-muted small d-none d-md-table-cell">{{ t('SKU') }}</th>
          <th class="text-uppercase text-muted small">{{ t('Price') }}</th>
          <th class="text-uppercase text-muted small">{{ t('Stock') }}</th>
          <th class="text-uppercase text-muted small">{{ t('Status') }}</th>
          <th class="text-uppercase text-muted small text-end text-md-start">{{ t('Actions') }}</th>
        </tr>
      </thead>
      <tbody>
        <ProductRow
          v-for="product in props.products"
          :key="product.id"
          :product="product"
          :can-manage="props.canManage"
          @edit="emit('edit', product)"
          @adjust="emit('adjust', product)"
          @history="emit('history', product)"
        />
      </tbody>
    </table>
  </div>

  <div class="d-md-none d-flex flex-column gap-2 p-3 mobile-product-list">
    <article
      v-for="product in props.products"
      :key="product.id"
      class="card border rounded-3 p-3"
      :class="{ 'text-muted': !product.active }"
    >
      <div class="d-flex justify-content-between align-items-start gap-2">
        <div class="product-card-name">
          <strong class="d-block text-dark">{{ product.name }}</strong>
          <span class="small text-muted">{{ t('SKU') }}: {{ product.sku }}</span>
        </div>
        <div class="d-flex flex-column align-items-end gap-1">
          <span v-if="!product.active" class="badge bg-secondary-subtle text-secondary">
            {{ t('inactive') }}
          </span>
          <LowStockBadge :stock="product.stockQuantity" :threshold="product.lowStockThreshold" />
        </div>
      </div>

      <div class="d-flex justify-content-between gap-2 mt-2 small">
        <span>{{ t('Price') }}: <strong>${{ product.sellingPrice.toFixed(2) }}</strong></span>
        <span>{{ t('Stock') }}: <strong>{{ product.stockQuantity }}</strong></span>
      </div>

      <div class="d-flex flex-wrap gap-2 mt-3">
        <button
          v-if="props.canManage"
          type="button"
          class="btn btn-outline-primary btn-sm"
          @click="emit('edit', product)"
        >{{ t('Edit') }}</button>
        <button
          v-if="props.canManage"
          type="button"
          class="btn btn-outline-primary btn-sm"
          @click="emit('adjust', product)"
        >{{ t('Adjust') }}</button>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          @click="emit('history', product)"
        >{{ t('History') }}</button>
      </div>
    </article>
  </div>
</template>

<style scoped>
.product-card-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

th {
  padding: 12px 10px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
}
</style>
