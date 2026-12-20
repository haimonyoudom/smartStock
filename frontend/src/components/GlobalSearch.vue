<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { productsApi } from '@/api/products'
import { salesApi } from '@/api/sales'
import { fetchAllPages } from '@/api/pagination'
import type { Product, Sale } from '@/types'
import { useI18n } from '@/i18n'

const props = defineProps<{ inputId: string }>()
const router = useRouter()
const { t } = useI18n()
const query = ref('')
const products = ref<Product[]>([])
const sales = ref<Sale[]>([])
const state = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const error = ref<string | null>(null)
const isOpen = ref(false)
const loaded = ref(false)
let blurTimer: ReturnType<typeof setTimeout> | undefined

const normalizedQuery = computed(() => query.value.trim().toLocaleLowerCase())
const productResults = computed(() =>
  products.value
    .filter((product) => `${product.name} ${product.sku}`.toLocaleLowerCase().includes(normalizedQuery.value))
    .slice(0, 5),
)
const saleResults = computed(() =>
  sales.value
    .filter((sale) => `${sale.id} ${sale.saleNumber}`.toLocaleLowerCase().includes(normalizedQuery.value))
    .slice(0, 5),
)

async function loadResults() {
  state.value = 'loading'
  error.value = null
  try {
    const [productList, saleList] = await Promise.all([
      fetchAllPages((pagination) => productsApi.list(pagination)),
      fetchAllPages((pagination) => salesApi.list(pagination)),
    ])
    products.value = productList
    sales.value = saleList
    loaded.value = true
    state.value = 'success'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('Could not search products and sales.')
    state.value = 'error'
  }
}

watch(normalizedQuery, (value) => {
  isOpen.value = value.length > 0
  if (value.length >= 2 && !loaded.value && state.value !== 'loading') void loadResults()
})

function openProduct(product: Product) {
  isOpen.value = false
  void router.push({ name: 'product-detail', params: { id: product.id } })
}

function openSale(sale: Sale) {
  isOpen.value = false
  void router.push({ name: 'sale', query: { saleId: sale.id } })
}

function closeAfterBlur() {
  blurTimer = setTimeout(() => {
    isOpen.value = false
  }, 150)
}

function cancelBlur() {
  if (blurTimer) clearTimeout(blurTimer)
}
</script>

<template>
  <div class="global-search" @focusin="cancelBlur" @focusout="closeAfterBlur">
    <label class="visually-hidden" :for="props.inputId">{{ t('Search products, SKUs, and sales') }}</label>
    <div class="input-group">
      <span class="input-group-text bg-white border-end-0" aria-hidden="true">⌕</span>
      <input
        :id="props.inputId"
        v-model="query"
        type="search"
        class="form-control border-start-0"
        :placeholder="t('Search products, SKUs, and sales')"
        autocomplete="off"
        role="combobox"
        aria-autocomplete="list"
        :aria-controls="`${props.inputId}-results`"
        :aria-expanded="isOpen"
        @focus="isOpen = query.trim().length > 0"
        @keydown.esc="isOpen = false"
      />
    </div>

    <div v-if="isOpen" :id="`${props.inputId}-results`" class="search-results shadow" role="listbox">
      <p v-if="normalizedQuery.length < 2" class="mb-0 p-3 small text-muted">
        {{ t('Type at least two characters to search.') }}
      </p>
      <p v-else-if="state === 'loading'" class="mb-0 p-3 small text-muted" role="status">
        {{ t('Searching...') }}
      </p>
      <div v-else-if="state === 'error'" class="p-3 small text-danger" role="alert">
        <p class="mb-2">{{ error }}</p>
        <button class="btn btn-sm btn-outline-danger" type="button" @click="loadResults">{{ t('Try again') }}</button>
      </div>
      <div v-else-if="state === 'success'">
        <section v-if="productResults.length" aria-labelledby="search-products-heading">
          <h2 id="search-products-heading" class="result-heading">{{ t('Products') }}</h2>
          <button
            v-for="product in productResults"
            :key="product.id"
            class="search-result"
            type="button"
            role="option"
            @mousedown.prevent
            @click="openProduct(product)"
          >
            <span class="fw-semibold">{{ product.name }}</span>
            <span class="text-muted small">{{ product.sku }} · {{ product.stockQuantity }} {{ t('in stock') }}</span>
          </button>
        </section>
        <section v-if="saleResults.length" aria-labelledby="search-sales-heading">
          <h2 id="search-sales-heading" class="result-heading">{{ t('Sales') }}</h2>
          <button
            v-for="sale in saleResults"
            :key="sale.id"
            class="search-result"
            type="button"
            role="option"
            @mousedown.prevent
            @click="openSale(sale)"
          >
            <span class="fw-semibold">{{ t('Receipt') }} #{{ sale.saleNumber }}</span>
            <span class="text-muted small">{{ sale.id }} · ${{ sale.totalAmount.toFixed(2) }}</span>
          </button>
        </section>
        <p v-if="productResults.length === 0 && saleResults.length === 0" class="mb-0 p-3 small text-muted">
          {{ t('No matching products or sales.') }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.global-search {
  position: relative;
  width: 100%;
}

.global-search :deep(.form-control:focus) {
  box-shadow: none;
  border-color: #86a7ef;
}

.search-results {
  position: absolute;
  z-index: 1060;
  top: calc(100% + 6px);
  right: 0;
  left: 0;
  max-height: min(60vh, 420px);
  overflow-y: auto;
  border: 1px solid #e3e9f2;
  border-radius: 10px;
  background: #fff;
}

.result-heading {
  margin: 0;
  padding: 10px 12px 5px;
  color: #64748b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.search-result {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 2px;
  padding: 9px 12px;
  border: 0;
  background: #fff;
  text-align: left;
}

.search-result:hover,
.search-result:focus-visible {
  outline: 0;
  background: #f2f6ff;
}
</style>
