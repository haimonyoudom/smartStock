<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { productsApi } from '@/api/products'
import { normalizePaginatedResponse } from '@/api/pagination'
import { useSalesStore } from '@/stores/sales'
import ProductSelect from '@/components/ProductSelect.vue'
import CartTable from '@/components/CartTable.vue'
import SaleSummary from '@/components/SaleSummary.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import type { CartItem, CartLine, PaymentMethod, Product, Sale } from '@/types'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const salesStore = useSalesStore()

const products = ref<Product[]>([])
const productById = ref<Record<string, Product>>({})
const total = ref(0)
const page = ref(1)
const pageSize = 10
const search = ref('')
const productsStatus = ref<'loading' | 'success' | 'error'>('loading')
const productsError = ref<string | null>(null)
let activeRequest = 0

const cart = ref<CartItem[]>([])
const errorMessage = ref<string | null>(null)
const warningMessage = ref<string | null>(null)
const savedSale = ref<Sale | null>(null)
const showAllReceiptItems = ref(false)
const saving = ref(false)
const paymentMethod = ref<PaymentMethod | ''>('')

async function loadProducts() {
  const requestId = ++activeRequest
  productsStatus.value = 'loading'
  productsError.value = null
  try {
    const response = normalizePaginatedResponse(
      await productsApi.list({
        page: page.value,
        pageSize,
        active: true,
        search: search.value.trim() || undefined,
      }),
      page.value,
      pageSize,
    )
    if (requestId !== activeRequest) return
    const activeItems = response.items.filter((p) => p.active)
    products.value = activeItems
    total.value = response.total
    page.value = response.page

    const nextMap = { ...productById.value }
    for (const item of activeItems) {
      nextMap[item.id] = item
    }
    productById.value = nextMap
    productsStatus.value = 'success'
  } catch (e) {
    if (requestId !== activeRequest) return
    productsError.value = e instanceof Error ? e.message : t('Something went wrong')
    productsStatus.value = 'error'
  }
}

onMounted(() => {
  void loadProducts()
})

function onSearchChange(nextSearch: string) {
  search.value = nextSearch
  page.value = 1
  void loadProducts()
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  void loadProducts()
}

const cartLines = computed<CartLine[]>(() =>
  cart.value.flatMap((item) => {
    const product = productById.value[item.productId]
    if (!product) return []
    return [{
      productId: product.id,
      name: product.name,
      unitPrice: product.sellingPrice,
      quantity: item.quantity,
      stockQuantity: product.stockQuantity,
    }]
  }),
)

const totalAmount = computed(() =>
  Math.round(cartLines.value.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) * 100) / 100,
)

function onAdd(productId: string) {
  errorMessage.value = null
  warningMessage.value = null
  savedSale.value = null
  showAllReceiptItems.value = false

  const product = productById.value[productId]

  if (!product || !product.active) {
    errorMessage.value = t('This product is unavailable.')
    return
  }

  if (product.stockQuantity <= 0) {
    errorMessage.value = `${product.name} ${t('is out of stock.')}`
    return
  }

  const existing = cart.value.find(
    (item) => item.productId === productId,
  )

  if (existing) {
    if (existing.quantity < product.stockQuantity) {
      existing.quantity += 1
    } else {
      errorMessage.value =
        `${t('Not enough stock')}: ${product.name} (${product.stockQuantity} ${t('left')})`
    }
  } else {
    cart.value.push({
      productId,
      quantity: 1,
    })
  }
}

function onUpdateQuantity(productId: string, quantity: number) {
  const item = cart.value.find((i) => i.productId === productId)
  if (item) item.quantity = quantity
}

function onRemove(productId: string) {
  cart.value = cart.value.filter((i) => i.productId !== productId)
}

async function onComplete() {
  if (saving.value || !paymentMethod.value || cart.value.length === 0) return
  saving.value = true
  const soldCart = [...cart.value]
  const result = await salesStore.completeSale(cart.value, paymentMethod.value, {
    resolveProduct: (id) => productById.value[id],
    refreshProducts: async () => {
      const nextMap = { ...productById.value }
      for (const item of soldCart) {
        const cached = nextMap[item.productId]
        if (cached) {
          nextMap[item.productId] = {
            ...cached,
            stockQuantity: Math.max(0, cached.stockQuantity - item.quantity),
          }
        }
      }
      productById.value = nextMap
      await loadProducts()
      return productsStatus.value === 'success'
    },
  })
  saving.value = false
  if (result.ok) {
    cart.value = []
    errorMessage.value = null
    savedSale.value = result.sale
    showAllReceiptItems.value = false
    paymentMethod.value = ''
    warningMessage.value = result.warning ?? null
  } else {
    savedSale.value = null
    warningMessage.value = null
    errorMessage.value = result.error
  }
}

function paymentMethodLabel(method: PaymentMethod | null) {
  if (!method) return t('Not recorded')
  const labels: Record<PaymentMethod, string> = {
    CASH: t('Cash'),
    KHQR: 'KHQR',
    BANK_TRANSFER: t('Bank transfer'),
    CARD: t('Card'),
    OTHER: t('Other'),
  }
  return labels[method]
}

function productName(productId: string) {
  return productById.value[productId]?.name ?? t('Unknown product')
}

function printReceipt() {
  window.print()
}
</script>

<template>
  <section class="w-100" style="max-width: 1100px">
    <h1 class="page-title mb-1" style="color: #172b4d">{{ t('New Sale') }}</h1>
    <p class="text-muted mb-3 small">
      {{ t('Manage your store with a clear, simple workflow.') }}
    </p>
    <ErrorBanner :message="errorMessage" />
    <div v-if="warningMessage" class="alert alert-warning py-2 mb-3 small" role="status">
      {{ warningMessage }}
    </div>
    <div v-if="savedSale" class="card border-success shadow-sm mb-3 receipt-print" role="status">
      <div class="card-body">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <div>
            <h2 class="h5 text-success mb-1">{{ t('Sale recorded') }}</h2>
            <p class="mb-0 small text-muted">{{ t('Receipt') }} #{{ savedSale.saleNumber }}</p>
          </div>
          <button class="btn btn-sm btn-outline-primary no-print" type="button" @click="printReceipt">
            {{ t('Print receipt') }}
          </button>
        </div>
        <div class="d-flex flex-wrap gap-3 small mb-3">
          <span><span class="text-muted">{{ t('Date & time') }}:</span> {{ new Date(savedSale.saleDate).toLocaleString() }}</span>
          <span><span class="text-muted">{{ t('Payment method') }}:</span> {{ paymentMethodLabel(savedSale.paymentMethod) }}</span>
        </div>
        <div class="table-responsive">
          <table
            class="table table-sm align-middle mb-2 receipt-items-table"
            :class="{ 'receipt-items-expanded': showAllReceiptItems }"
          >
            <thead>
              <tr><th>{{ t('Item') }}</th><th class="text-center">{{ t('Qty') }}</th><th class="text-end">{{ t('Subtotal') }}</th></tr>
            </thead>
            <tbody>
              <tr
                v-for="(item, index) in savedSale.items"
                :key="item.id"
                :class="{
                  'receipt-item-mobile-overflow': index >= 5,
                  'receipt-item-tablet-overflow': index >= 10,
                }"
              >
                <td>
                  {{ productName(item.productId) }}
                  <small class="d-block text-muted">{{ t('Product ID') }}: {{ item.productId }}</small>
                  <small class="text-muted">{{ `$${item.unitPrice.toFixed(2)} ${t('each')}` }}</small>
                </td>
                <td class="text-center">{{ item.quantity }}</td>
                <td class="text-end">{{ `$${item.subtotal.toFixed(2)}` }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr><th colspan="2">{{ t('Total') }}</th><th class="text-end">{{ `$${savedSale.totalAmount.toFixed(2)}` }}</th></tr>
            </tfoot>
          </table>
          <div class="no-print">
            <button
              v-if="savedSale.items.length > 5"
              class="btn btn-link btn-sm px-0 receipt-items-toggle receipt-items-toggle-mobile"
              type="button"
              :aria-expanded="showAllReceiptItems"
              @click="showAllReceiptItems = !showAllReceiptItems"
            >
              {{ showAllReceiptItems ? t('Show fewer items') : `${t('Show all items')} (${savedSale.items.length})` }}
            </button>
            <button
              v-if="savedSale.items.length > 10"
              class="btn btn-link btn-sm px-0 receipt-items-toggle receipt-items-toggle-tablet"
              type="button"
              :aria-expanded="showAllReceiptItems"
              @click="showAllReceiptItems = !showAllReceiptItems"
            >
              {{ showAllReceiptItems ? t('Show fewer items') : `${t('Show all items')} (${savedSale.items.length})` }}
            </button>
          </div>
        </div>
        <p class="text-muted small mb-0">{{ t('Selecting a method records it only; no payment is processed.') }}</p>
      </div>
    </div>

    <div class="row g-3 align-items-start">
      <!-- Product picker -->
      <div class="col-12 col-md-5">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body p-3 p-md-4">
            <h2 class="mb-1" style="font-size: 16px; color: #172b4d">{{ t('Add products to sale') }}</h2>
            <p class="text-muted small mb-3">{{ t('Search and add available products to the cart.') }}</p>

            <ProductSelect
              :products="products"
              :search="search"
              :page="page"
              :page-size="pageSize"
              :total="total"
              :loading="productsStatus === 'loading'"
              :error="productsStatus === 'error' ? productsError : null"
              @add="onAdd"
              @update:search="onSearchChange"
              @update:page="onPageChange"
              @retry="loadProducts"
            />
          </div>
        </div>
      </div>

      <!-- Current Sale / Cart -->
      <div class="col-12 col-md-7">
        <div class="card border-0 shadow-sm">
          <div class="card-body p-2 p-sm-3 p-md-4">
            <h2 class="mb-2 mb-sm-3 px-1" style="font-size: 16px; color: #172b4d">{{ t('Current sale') }}</h2>
            <CartTable :lines="cartLines" @update-quantity="onUpdateQuantity" @remove="onRemove" />
            <div class="mt-3">
              <label for="payment-method" class="form-label small text-muted mb-1">{{ t('Payment method') }}</label>
              <select id="payment-method" v-model="paymentMethod" class="form-select">
                <option value="" disabled>{{ t('Select a payment method') }}</option>
                <option value="CASH">{{ t('Cash') }}</option>
                <option value="KHQR">KHQR</option>
                <option value="BANK_TRANSFER">{{ t('Bank transfer') }}</option>
                <option value="CARD">{{ t('Card') }}</option>
                <option value="OTHER">{{ t('Other') }}</option>
              </select>
            </div>
            <SaleSummary
              :total="totalAmount"
              :can-complete="cart.length > 0 && !!paymentMethod && !saving"
              @complete="onComplete"
            />
            <p v-if="cart.length > 0 && !paymentMethod" class="text-muted small text-center mt-2 mb-0">
              {{ t('Select a payment method to complete checkout.') }}
            </p>
            <p class="text-muted small text-center mt-2 mb-0">
              {{ t('Selecting a method records it only; no payment is processed.') }}
            </p>
            <p class="text-muted small text-center mt-2 mb-0" style="font-size: 11px">
              {{ saving ? t('Saving stock changes...') : t('Stock updates when the sale is saved.') }}
            </p>
          </div>
        </div>
      </div>
    </div>

  </section>
</template>

<style scoped>
.page-title {
  font-size: 22px;
}

.receipt-items-toggle {
  display: none;
}

@media (max-width: 767.98px) {
  .receipt-items-table:not(.receipt-items-expanded) .receipt-item-mobile-overflow {
    display: none;
  }
  .receipt-items-toggle-mobile {
    display: inline-block;
  }
}

@media (min-width: 768px) {
  .page-title {
    font-size: 26px;
  }
}

@media (min-width: 768px) and (max-width: 1199.98px) {
  .receipt-items-table:not(.receipt-items-expanded) .receipt-item-tablet-overflow {
    display: none;
  }
  .receipt-items-toggle-tablet {
    display: inline-block;
  }
}

@media print {
  .receipt-items-table tr.receipt-item-mobile-overflow,
  .receipt-items-table tr.receipt-item-tablet-overflow {
    display: table-row !important;
  }
  .receipt-items-toggle {
    display: none !important;
  }
}
</style>

<style>
@media print {
  body * {
    visibility: hidden !important;
  }
  .receipt-print,
  .receipt-print * {
    visibility: visible !important;
  }
  .receipt-print {
    position: absolute;
    inset: 0;
    border: 0 !important;
    box-shadow: none !important;
  }
  .no-print {
    display: none !important;
  }
}
</style>
