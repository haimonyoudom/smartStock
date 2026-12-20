<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Product } from '@/types'
import { useI18n } from '@/i18n'

const emit = defineEmits<{ add: [productId: string] }>()
const { t } = useI18n()

const { products } = defineProps<{ products: Product[] }>()
const search = ref('')
const filteredProducts = computed(() => products.filter((p) =>
  `${p.name} ${p.sku}`.toLowerCase().includes(search.value.toLowerCase()),
))
</script>

<template>
  <div class="d-flex flex-column gap-2">
    <input
      v-model="search"
      class="form-control mb-1"
      :placeholder="`⌕  ${t('Search or select a product...')}`"
    />

    <div
      v-for="product in filteredProducts"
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
        :disabled="product.stockQuantity === 0"
        @click="emit('add', product.id)"
      >＋ {{ t('Add') }}</button>
    </div>

    <p v-if="filteredProducts.length === 0" class="text-muted small mb-0 py-2">
      {{ t('No available products found.') }}
    </p>
  </div>
</template>
