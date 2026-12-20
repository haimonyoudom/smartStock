<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useProductsStore } from '@/stores/products'
import ProductTable from '@/components/ProductTable.vue'
import PaginationControls from '@/components/PaginationControls.vue'
import type { Product } from '@/types'
import ProductFormModal from '@/components/ProductFormModal.vue'
import StockAdjustModal from '@/components/StockAdjustModal.vue'
import { productsApi } from '@/api/products'
import { normalizePaginatedResponse } from '@/api/pagination'
import type { ProductForm } from '@/validation'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/i18n'

const router = useRouter()
const route = useRoute()

const auth = useAuthStore()
const { t } = useI18n()
const productsStore = useProductsStore()

const products = ref<Product[]>([])
const total = ref(0)
const status = ref<'loading' | 'success' | 'error'>('loading')
const error = ref<string | null>(null)
const search = ref('')
const page = ref(1)
const pageSize = 10
let activeRequest = 0

async function loadProducts() {
  const requestId = ++activeRequest
  status.value = 'loading'
  error.value = null
  try {
    const response = normalizePaginatedResponse(
      await productsApi.list({
        page: page.value,
        pageSize,
        search: search.value.trim() || undefined,
      }),
      page.value,
      pageSize,
    )
    if (requestId !== activeRequest) return
    products.value = response.items
    total.value = response.total
    page.value = response.page
    status.value = 'success'
  } catch (e) {
    if (requestId !== activeRequest) return
    error.value = e instanceof Error ? e.message : t('Something went wrong')
    status.value = 'error'
  }
}

onMounted(() => {
  void loadProducts()
})

watch(search, () => {
  page.value = 1
  void loadProducts()
})

function onPageChange(nextPage: number) {
  page.value = nextPage
  void loadProducts()
}

const canManage = computed(() => auth.currentUser?.role === 'OWNER')
const message = ref('')
const showForm = ref(false)
const editingProduct = ref<Product | null>(null)
const saving = ref(false)
const serverError = ref<string | null>(null)

const adjustingProduct = ref<Product | null>(null)
const savingStock = ref(false)
const stockError = ref<string | null>(null)

const takenSkus = computed(() => products.value.map((p) => p.sku.toUpperCase()))

function openAdd() {
  editingProduct.value = null
  serverError.value = null
  showForm.value = true
}

function onEdit(product: Product) {
  editingProduct.value = product
  serverError.value = null
  showForm.value = true
}

async function onSave(data: ProductForm & { reason: string }) {
  saving.value = true
  serverError.value = null
  try {
    const { reason, ...productData } = data
    const stockChanged = editingProduct.value !== null
      && productData.stockQuantity !== editingProduct.value.stockQuantity
    const saved = editingProduct.value
      ? await productsApi.update(editingProduct.value.id, {
        ...productData,
        ...(stockChanged ? { reason } : {}),
      })
      : await productsApi.create(productData)
    productsStore.replace(saved)
    showForm.value = false
    await loadProducts()
  } catch (e) {
    serverError.value = e instanceof Error ? e.message : t('Could not save the product.')
  } finally {
    saving.value = false
  }
}

function onAdjust(product: Product) {
  stockError.value = null
  adjustingProduct.value = product
}

async function onSaveAdjust(payload: { change: number; reason: string }) {
  if (!adjustingProduct.value) return
  const target = adjustingProduct.value
  if (!Number.isInteger(payload.change) || payload.change === 0) {
    stockError.value = 'Enter a whole number that is not 0.'
    message.value = stockError.value
    return
  }
  if (!payload.reason.trim()) {
    stockError.value = 'A reason is required.'
    message.value = stockError.value
    return
  }
  if (target.stockQuantity + payload.change < 0) {
    stockError.value = `Stock cannot go below 0 (${target.name} has ${target.stockQuantity}).`
    message.value = stockError.value
    return
  }

  savingStock.value = true
  stockError.value = null
  try {
    const updatedProduct = await productsApi.adjustStock(
      target.id,
      payload.change,
      payload.reason.trim(),
    )
    products.value = products.value.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
    productsStore.replace(updatedProduct)
    adjustingProduct.value = null
    message.value = t('Stock adjustment saved.')
  } catch (e) {
    const errMsg = e instanceof Error
      ? `Could not save stock changes: ${e.message}`
      : 'Could not save stock changes.'
    message.value = errMsg
    stockError.value = errMsg
  } finally {
    savingStock.value = false
  }
}

function onHistory(product: Product) {
  router.push({ name: 'product-detail', params: { id: product.id } })
}
</script>

<template>
  <section style="max-width: 1000px">
    <div v-if="route.query.denied" class="alert alert-danger py-2 mb-3" role="alert">
      {{ t('Only the owner can open that page.') }}
    </div>

    <h1 class="page-title mb-1" style="color: #172b4d">{{ t('Products') }}</h1>
    <p class="text-muted mb-3 mb-md-4 small">
      {{ t('Manage your store with a clear, simple workflow.') }}
    </p>

    <!-- Overview card -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3">
        <div>
          <h2 class="mb-1" style="font-size: 16px; color: #172b4d">{{ t('Inventory overview') }}</h2>
          <p class="mb-0 text-muted" style="font-size: 12px">
            {{ t('Keep product details and stock levels up to date.') }}
          </p>
        </div>

        <div class="d-flex flex-column flex-sm-row gap-2 align-items-stretch align-items-sm-center">
          <button
            v-if="canManage"
            class="btn btn-primary d-inline-flex align-items-center justify-content-center text-nowrap py-2 px-3"
            type="button"
            @click="openAdd"
          >
            ＋ {{ t('Add Product') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Edit / Add Product Modal -->
    <ProductFormModal
      v-if="showForm"
      :product="editingProduct"
      :taken-skus="takenSkus"
      :pending="saving"
      :server-error="serverError"
      @save="onSave"
      @cancel="showForm = false"
    />

    <!-- Adjust Stock Modal -->
    <StockAdjustModal
      v-if="adjustingProduct"
      :product="adjustingProduct"
      :pending="savingStock"
      :server-error="stockError"
      @save="onSaveAdjust"
      @cancel="adjustingProduct = null; message = ''; stockError = null"
    />

    <!-- Products table card -->
    <div class="card border-0 shadow-sm">
      <div class="card-body pb-0">
        <div class="d-flex justify-content-between align-items-center mb-3 px-1">
          <h2 class="mb-0" style="font-size: 16px; color: #172b4d">{{ t('Products') }}</h2>
          <span class="text-muted" style="font-size: 12px">{{ total }} {{ t('products') }}</span>
        </div>
        <div class="px-1 pb-3">
          <label class="visually-hidden" for="products-search">{{ t('Search products') }}</label>
          <input
            id="products-search"
            v-model="search"
            class="form-control"
            type="search"
            :placeholder="t('Search by product name or SKU')"
          />
        </div>
      </div>

      <p v-if="status === 'loading'" class="text-muted px-4 pb-3" role="status">{{ t('Loading...') }}</p>

      <div v-else-if="status === 'error'" class="px-4 pb-3" role="alert">
        <p class="text-danger mb-2">{{ error }}</p>
        <button class="btn btn-sm btn-outline-secondary" type="button" @click="loadProducts">
          {{ t('Try again') }}
        </button>
      </div>

      <p v-else-if="status === 'success' && products.length === 0" class="text-muted px-4 pb-3">
        {{ search.trim() ? t('No products match your search.') : t('No products yet. Add your first one.') }}
      </p>

      <ProductTable
        v-else-if="status === 'success'"
        :products="products"
        :can-manage="canManage"
        @edit="onEdit"
        @adjust="onAdjust"
        @history="onHistory"
      />
      <PaginationControls
        v-if="status === 'success' && total > 0"
        class="p-3"
        :page="page"
        :page-size="pageSize"
        :total="total"
        item-label="products"
        aria-label="Product pages"
        @update:page="onPageChange"
      />
    </div>

    <p v-if="message" class="mt-3 text-danger small">{{ message }}</p>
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
