<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useProductsStore } from '@/stores/products'
import { useSalesStore } from '@/stores/sales'
import ProductSelect from '@/components/ProductSelect.vue'
import CartTable from '@/components/CartTable.vue'
import SaleSummary from '@/components/SaleSummary.vue'
import ErrorBanner from '@/components/ErrorBanner.vue'
import type { CartItem, CartLine, PaymentMethod } from '@/types'
import { useI18n } from '@/i18n'

const productsStore = useProductsStore()
const { t } = useI18n()
const salesStore = useSalesStore()
const { status: productsStatus, error: productsError } = storeToRefs(productsStore)

const cart = ref<CartItem[]>([])
const errorMessage = ref<string | null>(null)
const successMessage = ref<string | null>(null)
const saving = ref(false)
const paymentMethod = ref<PaymentMethod | ''>('')

onMounted(() => productsStore.fetchAll())

const activeProducts = computed(() => productsStore.products.filter((p) => p.active))

const cartLines = computed<CartLine[]>(() =>
  cart.value.flatMap((item) => {
    const product = productsStore.products.find((p) => p.id === item.productId)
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

const total = computed(() =>
  Math.round(cartLines.value.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) * 100) / 100,
)

function onAdd(productId: string) {
  errorMessage.value = null
  successMessage.value = null

  const product = productsStore.products.find(
    (p) => p.id === productId,
  )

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
  const result = await salesStore.completeSale(cart.value, paymentMethod.value)
  saving.value = false
  if (result.ok) {
    cart.value = []
    errorMessage.value = null
    successMessage.value = `${t('Sale')} #${result.sale.saleNumber} ${t('saved.')} ${t('Payment method')}: ${paymentMethodLabel(result.sale.paymentMethod)}. ${t('Total')} $${result.sale.totalAmount.toFixed(2)}.${result.warning ? ` ${result.warning}` : ''}`
    paymentMethod.value = ''
  } else {
    successMessage.value = null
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
</script>

<template>
  <section class="w-100" style="max-width: 1100px">
    <h1 class="page-title mb-1" style="color: #172b4d">{{ t('New Sale') }}</h1>
    <p class="text-muted mb-3 small">
      {{ t('Manage your store with a clear, simple workflow.') }}
    </p>
    <ErrorBanner :message="errorMessage" />
    <div v-if="successMessage" class="alert alert-success py-2 mb-3 small" role="alert">
      {{ successMessage }}
    </div>

    <div class="row g-3 align-items-start">
      <!-- Product picker -->
      <div class="col-12 col-md-5">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body p-3 p-md-4">
            <h2 class="mb-1" style="font-size: 16px; color: #172b4d">{{ t('Add products to sale') }}</h2>
            <p class="text-muted small mb-3">{{ t('Search and add available products to the cart.') }}</p>

            <p v-if="productsStatus === 'loading'" class="text-muted small">{{ t('Loading products...') }}</p>
            <div v-else-if="productsStatus === 'error'">
              <ErrorBanner :message="productsError" />
              <button class="btn btn-sm btn-outline-secondary mt-2" type="button" @click="productsStore.fetchAll()">
                {{ t('Try again') }}
              </button>
            </div>
            <ProductSelect
              v-else-if="productsStatus === 'success'"
              :products="activeProducts"
              @add="onAdd"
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
              :total="total"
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
              {{ saving ? t('Saving stock changes...') : t('Stock updates after successful checkout.') }}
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
@media (min-width: 768px) {
  .page-title {
    font-size: 26px;
  }
}
</style>
