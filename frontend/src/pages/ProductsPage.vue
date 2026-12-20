<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useProductsStore } from '@/stores/products'
import ProductTable from '@/components/ProductTable.vue'
import type { Product } from '@/types'
import ProductFormModal from '@/components/ProductFormModal.vue'
import StockAdjustModal from '@/components/StockAdjustModal.vue'
import { productsApi } from '@/api/products'
import type { ProductForm } from '@/validation'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/i18n'

const router = useRouter()
const route = useRoute()

const auth = useAuthStore()
const { t } = useI18n()
const productsStore = useProductsStore()
const { products, status, error } = storeToRefs(productsStore)
const search = ref('')
const page = ref(1)
const pageSize = 10

onMounted(() => productsStore.fetchAll())

const canManage = computed(() => auth.currentUser?.role === 'OWNER')
const filteredProducts = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  return products.value.filter((product) =>
    !query || `${product.name} ${product.sku}`.toLocaleLowerCase().includes(query),
  )
})
const pageCount = computed(() => Math.max(1, Math.ceil(filteredProducts.value.length / pageSize)))
const visibleProducts = computed(() =>
  filteredProducts.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)
watch(search, () => { page.value = 1 })
watch(pageCount, (count) => { if (page.value > count) page.value = count })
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
    if (stockChanged) {
      try {
        await productsStore.refreshMovements()
      } catch (e) {
        message.value = e instanceof Error
          ? `Product saved, but movement history could not be refreshed: ${e.message}`
          : t('Product saved, but movement history could not be refreshed.')
      }
    }
  } catch (e) {
    serverError.value = e instanceof Error ? e.message : t('Could not save the product.')
  } finally {
    saving.value = false
  }
}

function onAdjust(product: Product) {
  adjustingProduct.value = product
}

async function onSaveAdjust(payload: { change: number; reason: string }) {
  if (!adjustingProduct.value) return
  savingStock.value = true
  stockError.value = null
  try {
    const result = await productsStore.adjustStock(adjustingProduct.value.id, payload.change, payload.reason)
    if (result.ok) {
      adjustingProduct.value = null
      message.value = result.warning ?? t('Stock adjustment saved.')
    } else {
      message.value = result.error
      stockError.value = result.error
    }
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
          <span class="text-muted" style="font-size: 12px">{{ filteredProducts.length }} {{ t('products') }}</span>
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

      <p v-if="status === 'loading'" class="text-muted px-4 pb-3">{{ t('Loading...') }}</p>

      <div v-else-if="status === 'error'" class="px-4 pb-3">
        <p class="text-danger mb-2">{{ error }}</p>
        <button class="btn btn-sm btn-outline-secondary" type="button" @click="productsStore.fetchAll()">
          {{ t('Try again') }}
        </button>
      </div>

      <p v-else-if="status === 'success' && filteredProducts.length === 0" class="text-muted px-4 pb-3">
        {{ products.length === 0 ? t('No products yet. Add your first one.') : t('No products match your search.') }}
      </p>

      <ProductTable
        v-else-if="status === 'success'"
        :products="visibleProducts"
        :can-manage="canManage"
        @edit="onEdit"
        @adjust="onAdjust"
        @history="onHistory"
      />
      <div v-if="status === 'success' && filteredProducts.length > 0" class="d-flex justify-content-between align-items-center gap-2 p-3">
        <span class="small text-muted">{{ t('Page') }} {{ page }} / {{ pageCount }}</span>
        <div class="btn-group btn-group-sm" role="group" :aria-label="t('Product pages')">
          <button class="btn btn-outline-secondary" type="button" :disabled="page <= 1" @click="page--">{{ t('Previous') }}</button>
          <button class="btn btn-outline-secondary" type="button" :disabled="page >= pageCount" @click="page++">{{ t('Next') }}</button>
        </div>
      </div>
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
