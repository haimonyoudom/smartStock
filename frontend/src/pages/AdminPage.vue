<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import CashierFormModal from '@/components/CashierFormModal.vue'
import ProductFormModal from '@/components/ProductFormModal.vue'
import StockAdjustModal from '@/components/StockAdjustModal.vue'
import { productsApi } from '@/api/products'
import { usersApi, type UserSummary } from '@/api/users'
import { useI18n } from '@/i18n'
import { useProductsStore } from '@/stores/products'
import type { Product } from '@/types'
import type { ProductForm } from '@/validation'

const productsStore = useProductsStore()
const { t } = useI18n()
const { products, stockMovements, status: productsStatus, error: productsError } = storeToRefs(productsStore)
const users = ref<UserSummary[]>([])
const usersStatus = ref<'loading' | 'success' | 'error'>('loading')
const usersError = ref<string | null>(null)
const userActionId = ref<string | null>(null)
const savingUser = ref(false)
const savingProduct = ref(false)
const savingStock = ref(false)
const userFormError = ref<string | null>(null)
const productFormError = ref<string | null>(null)
const stockFormError = ref<string | null>(null)
const notice = ref<string | null>(null)
const showCashierForm = ref(false)
const showProductForm = ref(false)
const showStockForm = ref(false)
const adjustingProductId = ref('')
const selectedProduct = computed(() => products.value.find((product) => product.id === adjustingProductId.value) ?? null)
const activeProducts = computed(() => products.value.filter((product) => product.active))

async function loadUsers() {
  usersStatus.value = 'loading'
  usersError.value = null
  try {
    users.value = await usersApi.list()
    usersStatus.value = 'success'
  } catch (error) {
    usersStatus.value = 'error'
    usersError.value = error instanceof Error ? error.message : t('Could not load users.')
  }
}

onMounted(() => {
  void Promise.all([loadUsers(), productsStore.fetchAll()])
})

async function createCashier(data: { name: string; email: string; password: string }) {
  savingUser.value = true
  userFormError.value = null
  try {
    const created = await usersApi.createCashier(data)
    users.value = [created, ...users.value]
    await loadUsers()
    showCashierForm.value = false
    notice.value = usersStatus.value === 'success'
      ? t('Cashier account created.')
      : t('Cashier account created; refresh the user list to verify it.')
  } catch (error) {
    userFormError.value = error instanceof Error ? error.message : t('Could not create cashier account.')
  } finally {
    savingUser.value = false
  }
}

async function toggleUser(user: UserSummary) {
  userActionId.value = user.id
  notice.value = null
  try {
    const updated = await usersApi.setActive(user.id, !user.active)
    users.value = users.value.map((item) => item.id === updated.id ? updated : item)
    notice.value = `${updated.name} ${t(updated.active ? 'activated.' : 'deactivated.')}`
  } catch (error) {
    usersError.value = error instanceof Error ? error.message : t('Could not update cashier status.')
  } finally {
    userActionId.value = null
  }
}

async function createProduct(data: ProductForm) {
  savingProduct.value = true
  productFormError.value = null
  try {
    const created = await productsApi.create(data)
    productsStore.replace(created)
    showProductForm.value = false
    notice.value = 'Product created.'
  } catch (error) {
    productFormError.value = error instanceof Error ? error.message : t('Could not create product.')
  } finally {
    savingProduct.value = false
  }
}

async function saveStock(payload: { change: number; reason: string }) {
  if (!selectedProduct.value) return
  savingStock.value = true
  stockFormError.value = null
  try {
    const result = await productsStore.adjustStock(selectedProduct.value.id, payload.change, payload.reason)
    if (!result.ok) {
      stockFormError.value = result.error
      return
    }
    adjustingProductId.value = ''
    showStockForm.value = false
    notice.value = result.warning ?? t('Stock adjusted and movement history updated.')
  } finally {
    savingStock.value = false
  }
}
</script>

<template>
  <section class="admin-page">
    <header class="mb-4">
      <h1 class="page-title mb-1">{{ t('Admin') }}</h1>
      <p class="text-muted mb-0">{{ t('Manage your business users, products, and stock.') }}</p>
    </header>

    <div v-if="notice" class="alert alert-success py-2" role="status">{{ notice }}</div>

    <section class="card border-0 shadow-sm mb-4" aria-labelledby="users-heading">
      <div class="card-body">
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
          <div>
            <h2 id="users-heading" class="section-title mb-1">{{ t('Cashier accounts') }}</h2>
            <p class="text-muted small mb-0">{{ t('Only owners can create and manage staff accounts.') }}</p>
          </div>
          <button class="btn btn-primary" type="button" @click="userFormError = null; showCashierForm = true">
            + {{ t('Create cashier') }}
          </button>
        </div>

        <p v-if="usersStatus === 'loading'" class="text-muted mb-0" role="status">{{ t('Loading users...') }}</p>
        <div v-else-if="usersStatus === 'error'" class="alert alert-danger mb-0" role="alert">
          {{ usersError }}
          <button class="btn btn-sm btn-outline-danger ms-2" type="button" @click="loadUsers">{{ t('Retry') }}</button>
        </div>
        <div v-else-if="users.length === 0" class="text-muted py-2">{{ t('No users found.') }}</div>
        <div v-else class="table-responsive">
          <table class="table align-middle mb-0">
            <thead>
              <tr><th scope="col">{{ t('Name') }}</th><th scope="col">{{ t('Email') }}</th><th scope="col">{{ t('Role') }}</th><th scope="col">{{ t('Status') }}</th><th scope="col"><span class="visually-hidden">{{ t('Actions') }}</span></th></tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user.id">
                <td>{{ user.name }}</td>
                <td>{{ user.email }}</td>
                <td>{{ user.role }}</td>
                <td><span :class="user.active ? 'badge text-bg-success' : 'badge text-bg-secondary'">{{ user.active ? t('Active') : t('Inactive') }}</span></td>
                <td class="text-end">
                  <button
                    v-if="user.role === 'CASHIER'"
                    class="btn btn-sm"
                    :class="user.active ? 'btn-outline-danger' : 'btn-outline-success'"
                    type="button"
                    :disabled="userActionId === user.id"
                    @click="toggleUser(user)"
                  >
                    {{ userActionId === user.id ? t('Saving...') : user.active ? t('Deactivate') : t('Activate') }}
                  </button>
                  <span v-else class="small text-muted">{{ t('Owner') }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="usersError && usersStatus === 'success'" class="text-danger small mt-3 mb-0" role="alert">{{ usersError }}</p>
      </div>
    </section>

    <section class="card border-0 shadow-sm mb-4" aria-labelledby="products-heading">
      <div class="card-body">
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
          <div>
            <h2 id="products-heading" class="section-title mb-1">{{ t('Products') }}</h2>
            <p class="text-muted small mb-0">{{ t('Create inventory items for your business.') }}</p>
          </div>
          <button class="btn btn-primary" type="button" @click="productFormError = null; showProductForm = true">
            + {{ t('Create product') }}
          </button>
        </div>
        <p v-if="productsStatus === 'loading'" class="text-muted mb-0" role="status">{{ t('Loading products...') }}</p>
        <div v-else-if="productsStatus === 'error'" class="alert alert-danger mb-0" role="alert">
          {{ productsError }}
          <button class="btn btn-sm btn-outline-danger ms-2" type="button" @click="productsStore.fetchAll()">{{ t('Retry') }}</button>
        </div>
        <p v-else class="text-muted mb-0">{{ products.length }} {{ t('products loaded from the API.') }}</p>
      </div>
    </section>

    <section class="card border-0 shadow-sm" aria-labelledby="stock-heading">
      <div class="card-body">
        <h2 id="stock-heading" class="section-title mb-1">{{ t('Stock adjustment') }}</h2>
        <p class="text-muted small mb-3">{{ t('Adjustments update inventory and record a stock movement atomically.') }}</p>
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-8">
            <label for="stock-product" class="form-label">{{ t('Product') }}</label>
            <select id="stock-product" v-model="adjustingProductId" class="form-select">
              <option value="">{{ t('Select a product') }}</option>
              <option v-for="product in activeProducts" :key="product.id" :value="product.id">
                {{ product.name }} · {{ product.stockQuantity }} in stock
              </option>
            </select>
          </div>
          <div class="col-12 col-md-4">
            <button
              class="btn btn-outline-primary w-100"
              type="button"
              :disabled="!selectedProduct"
              @click="stockFormError = null; showStockForm = true"
            >
              {{ t('Enter adjustment') }}
            </button>
          </div>
        </div>
        <div v-if="stockMovements.length" class="mt-4">
          <h3 class="h6">{{ t('Recent stock movement history') }}</h3>
          <div class="table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr><th scope="col">{{ t('Product') }}</th><th scope="col">{{ t('Type') }}</th><th scope="col">{{ t('Change') }}</th><th scope="col">{{ t('Reason') }}</th><th scope="col">{{ t('Date') }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="movement in stockMovements.slice(0, 8)" :key="movement.id">
                  <td>{{ products.find((product) => product.id === movement.productId)?.name ?? movement.productId }}</td>
                  <td>{{ t(movement.movementType) }}</td>
                  <td :class="movement.quantityChange > 0 ? 'text-success' : 'text-danger'">
                    {{ movement.quantityChange > 0 ? '+' : '' }}{{ movement.quantityChange }}
                  </td>
                  <td>{{ movement.reason || '—' }}</td>
                  <td>{{ new Date(movement.createdAt).toLocaleString() }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <CashierFormModal
      v-if="showCashierForm"
      :pending="savingUser"
      :server-error="userFormError"
      @save="createCashier"
      @cancel="showCashierForm = false"
    />
    <ProductFormModal
      v-if="showProductForm"
      :product="null"
      :taken-skus="products.map((product) => product.sku.toUpperCase())"
      :pending="savingProduct"
      :server-error="productFormError"
      @save="createProduct"
      @cancel="showProductForm = false"
    />
    <StockAdjustModal
      v-if="showStockForm && selectedProduct"
      :product="selectedProduct"
      :pending="savingStock"
      :server-error="stockFormError"
      @save="saveStock"
      @cancel="showStockForm = false; stockFormError = null"
    />
  </section>
</template>

<style scoped>
.admin-page {
  max-width: 1000px;
}

.page-title {
  color: #172b4d;
  font-size: 26px;
}

.section-title {
  color: #172b4d;
  font-size: 17px;
}
</style>
