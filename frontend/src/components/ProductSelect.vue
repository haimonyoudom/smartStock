<script setup lang="ts">
import type { Product } from '@/types'
import ErrorBanner from '@/components/ErrorBanner.vue'
import PaginationControls from '@/components/PaginationControls.vue'
import { useI18n } from '@/i18n'

const emit = defineEmits<{
  add: [productId: string]
  'update:search': [value: string]
  'update:page': [page: number]
  retry: []
}>()
const { t } = useI18n()

withDefaults(
  defineProps<{
    products: Product[]
    search?: string
    page?: number
    pageSize?: number
    total?: number
    loading?: boolean
    error?: string | null
  }>(),
  {
    search: '',
    page: 1,
    pageSize: 10,
    total: 0,
    loading: false,
    error: null,
  },
)
</script>

<template>
  <div class="d-flex flex-column gap-2">
    <label class="visually-hidden" for="new-sale-product-search">{{ t('Search products') }}</label>
    <input
      id="new-sale-product-search"
      :value="search"
      class="form-control mb-1"
      type="search"
      :placeholder="`⌕  ${t('Search or select a product...')}`"
      @input="emit('update:search', ($event.target as HTMLInputElement).value)"
    />

    <p v-if="loading" class="text-muted small mb-0 py-2" role="status">
      {{ t('Loading products...') }}
    </p>

    <div v-else-if="error">
      <ErrorBanner :message="error" />
      <button class="btn btn-sm btn-outline-secondary mt-2" type="button" @click="emit('retry')">
        {{ t('Try again') }}
      </button>
    </div>

    <template v-else>
      <div
        v-for="product in products"
        :key="product.id"
        data-testid="product-select-item"
        class="d-flex justify-content-between align-items-center border rounded p-2 p-sm-3 bg-white"
      >
        <div class="pe-2">
          <strong class="d-block text-dark" style="font-size: 13px">{{ product.name }}</strong>
          <small class="text-muted d-block" style="font-size: 11px">
            ${{ product.sellingPrice.toFixed(2) }} · {{ product.stockQuantity }} {{ t('in stock') }}
          </small>
          <small class="text-muted d-block text-break" style="font-size: 10px">
            {{ t('SKU') }}: {{ product.sku }}
          </small>
        </div>
        <button
          type="button"
          class="btn btn-primary btn-sm flex-shrink-0 py-1 px-3"
          :disabled="!product.active || product.stockQuantity <= 0"
          @click="emit('add', product.id)"
        >＋ {{ t('Add') }}</button>
      </div>

      <p v-if="products.length === 0" class="text-muted small mb-0 py-2">
        {{ t('No available products found.') }}
      </p>

      <PaginationControls
        v-if="total > 0"
        class="pt-2"
        :page="page"
        :page-size="pageSize"
        :total="total"
        :loading="loading"
        item-label="products"
        aria-label="Product pages"
        @update:page="emit('update:page', $event)"
      />
    </template>
  </div>
</template>
