<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { productsApi } from '@/api/products'
import { salesApi } from '@/api/sales'
import { useAuthStore } from '@/stores/auth'
import type { PaymentMethod, Product, Sale } from '@/types'
import { locale, useI18n } from '@/i18n'

const auth = useAuthStore()
const { t } = useI18n()
const sales = ref<Sale[]>([])
const products = ref<Product[]>([])
const status = ref<'loading' | 'success' | 'error'>('loading')
const error = ref<string | null>(null)

// Draft inputs vs. the filter that is actually applied (Apply button)
const fromDraft = ref('')
const toDraft = ref('')
const paymentMethodDraft = ref('')
const applied = ref({ from: '', to: '', paymentMethod: '' })
const selectedId = ref<string | null>(null)

const paymentMethods: (PaymentMethod | null)[] = ['CASH', 'KHQR', 'BANK_TRANSFER', 'CARD', 'OTHER', null]

const rangeInvalid = computed(
  () => !!fromDraft.value && !!toDraft.value && fromDraft.value > toDraft.value,
)

function dayKey(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const filteredSales = computed(() =>
  sales.value
    .filter((sale) => {
      const day = dayKey(sale.saleDate)
      return (!applied.value.from || day >= applied.value.from)
        && (!applied.value.to || day <= applied.value.to)
        && (!applied.value.paymentMethod
          || (applied.value.paymentMethod === '__not_recorded__'
            ? !sale.paymentMethod
            : sale.paymentMethod === applied.value.paymentMethod))
    })
    .sort((a, b) => b.saleDate.localeCompare(a.saleDate)),
)

const completedSales = computed(() => filteredSales.value.filter((sale) => sale.status === 'COMPLETED'))

const totalRevenue = computed(
  () => Math.round(completedSales.value.reduce((sum, sale) => sum + sale.totalAmount, 0) * 100) / 100,
)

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

const paymentBreakdown = computed(() => paymentMethods.map((method) => {
  const matchingSales = completedSales.value.filter((sale) => sale.paymentMethod === method)
  return {
    method,
    label: paymentMethodLabel(method),
    count: matchingSales.length,
    total: matchingSales.reduce((sum, sale) => sum + sale.totalAmount, 0),
  }
}))

const selectedSale = computed(() => filteredSales.value.find((s) => s.id === selectedId.value) ?? null)

async function loadSales() {
  status.value = 'loading'
  error.value = null
  try {
    const [saleRecords, productRecords] = await Promise.all([
      salesApi.list(),
      productsApi.list(),
    ])
    sales.value = saleRecords
    products.value = productRecords
    status.value = 'success'
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('Could not load sales.')
    status.value = 'error'
  }
}

function applyFilters() {
  if (rangeInvalid.value) return
  applied.value = {
    from: fromDraft.value,
    to: toDraft.value,
    paymentMethod: paymentMethodDraft.value,
  }
}

function clearFilters() {
  fromDraft.value = ''
  toDraft.value = ''
  paymentMethodDraft.value = ''
  applied.value = { from: '', to: '', paymentMethod: '' }
}

function money(n: number) {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(locale.value === 'kh' ? 'km-KH' : 'en-US', {
    month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  })
}

function receipt(sale: Sale) {
  return `#${sale.saleNumber}`
}

function productName(productId: string) {
  return products.value.find((product) => product.id === productId)?.name ?? t('Unknown product')
}

onMounted(loadSales)
</script>

<template>
  <section class="sales-page">
    <h1 class="page-title mb-1" style="color: #172b4d">{{ t('Sales') }}</h1>
    <p class="text-muted mb-3 mb-md-4 small">{{ t('Manage your store with a clear, simple workflow.') }}</p>

    <!-- Filter sales -->
    <div class="card border-0 shadow-sm mb-3">
      <div class="card-body d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div>
          <h2 class="mb-1" style="font-size: 16px; color: #172b4d">{{ t('Filter sales') }}</h2>
          <p class="mb-0 text-muted" style="font-size: 12px">{{ t('Choose a date range to review transactions.') }}</p>
        </div>
        <form class="row g-2 align-items-end" @submit.prevent="applyFilters">
          <div class="col-6 col-sm-auto">
            <label for="sales-from" class="form-label text-muted mb-1" style="font-size: 11px">{{ t('FROM') }}</label>
            <input id="sales-from" v-model="fromDraft" class="form-control" type="date" />
          </div>
          <div class="col-6 col-sm-auto">
            <label for="sales-to" class="form-label text-muted mb-1" style="font-size: 11px">{{ t('TO') }}</label>
            <input id="sales-to" v-model="toDraft" class="form-control" type="date" />
          </div>
          <div class="col-12 col-sm-auto">
            <label for="sales-payment-method" class="form-label text-muted mb-1" style="font-size: 11px">{{ t('Payment method') }}</label>
            <select id="sales-payment-method" v-model="paymentMethodDraft" class="form-select">
              <option value="">{{ t('All payment methods') }}</option>
              <option
                v-for="method in paymentMethods"
                :key="method ?? 'not-recorded'"
                :value="method ?? '__not_recorded__'"
              >
                {{ paymentMethodLabel(method) }}
              </option>
            </select>
          </div>
          <div class="col-12 col-sm-auto d-flex gap-2">
            <button class="btn btn-primary flex-fill px-4" type="submit" :disabled="rangeInvalid">{{ t('Apply') }}</button>
            <button class="btn btn-outline-secondary" type="button" @click="clearFilters">{{ t('Clear') }}</button>
          </div>
        </form>
      </div>
      <p v-if="rangeInvalid" class="text-danger small px-3 pb-3 mb-0">
        {{ t('The “From” date must be on or before the “To” date.') }}
      </p>
    </div>

    <div v-if="status === 'loading'" class="text-muted py-4">{{ t('Loading sales...') }}</div>
    <div v-else-if="status === 'error'" class="alert alert-danger" role="alert">
      <p class="mb-2">{{ error }}</p>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="loadSales">{{ t('Try again') }}</button>
    </div>

    <template v-else>
      <!-- Summary cards -->
      <div class="row g-3 mb-3">
        <div class="col-12 col-sm-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">
                {{ t(auth.currentUser?.role === 'OWNER' ? 'Total business revenue' : 'Personal sales total') }}
              </span>
              <strong class="d-block summary-number">{{ money(totalRevenue) }}</strong>
            </div>
          </div>
        </div>
        <div class="col-12 col-sm-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Completed receipts') }}</span>
              <strong class="d-block summary-number">{{ completedSales.length.toLocaleString() }}</strong>
            </div>
          </div>
        </div>
      </div>
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body">
          <h2 class="mb-3" style="font-size: 16px; color: #172b4d">{{ t('Payment method breakdown') }}</h2>
          <div class="row g-3">
            <div v-for="entry in paymentBreakdown" :key="entry.method ?? 'not-recorded'" class="col-6 col-md-4 col-lg-2">
              <span class="text-muted small d-block">{{ entry.label }}</span>
              <strong class="d-block">{{ money(entry.total) }}</strong>
              <small class="text-muted">{{ entry.count }} {{ t('sales') }}</small>
            </div>
          </div>
        </div>
      </div>

      <!-- Sales transactions -->
      <div class="card border-0 shadow-sm">
        <div class="card-body pb-0">
          <div class="d-flex justify-content-between align-items-center mb-3 px-1">
            <h2 class="mb-0" style="font-size: 16px; color: #172b4d">{{ t('Sales transactions') }}</h2>
            <span class="text-muted d-none d-sm-inline" style="font-size: 12px">{{ t('Select a row to view details') }}</span>
          </div>
        </div>

        <p v-if="filteredSales.length === 0" class="text-muted px-4 pb-4 mb-0">
          {{ t(sales.length === 0 ? 'No sales have been recorded yet.' : 'No sales match the selected filters.') }}
        </p>

        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th class="text-uppercase text-muted small">{{ t('Date & time') }}</th>
                <th class="text-uppercase text-muted small">{{ t('Receipt') }}</th>
                <th class="text-uppercase text-muted small d-none d-sm-table-cell">{{ t('Staff ID') }}</th>
                <th class="text-uppercase text-muted small">{{ t('Payment method') }}</th>
                <th class="text-uppercase text-muted small">{{ t('Total') }}</th>
                <th class="text-uppercase text-muted small">{{ t('Status') }}</th>
                <th class="text-uppercase text-muted small text-end text-md-start">{{ t('Details') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="sale in filteredSales" :key="sale.id" role="button" @click="selectedId = sale.id">
                <td class="text-nowrap" style="font-size: 13px">{{ formatDate(sale.saleDate) }}</td>
                <td style="font-size: 13px">{{ receipt(sale) }}</td>
                <td class="d-none d-sm-table-cell text-truncate" style="font-size: 13px; max-width: 120px" :title="sale.createdById">
                  {{ sale.createdById }}
                </td>
                <td style="font-size: 13px">{{ paymentMethodLabel(sale.paymentMethod) }}</td>
                <td class="fw-bold" style="font-size: 13px">{{ money(sale.totalAmount) }}</td>
                <td>
                  <span class="badge" :class="sale.status === 'COMPLETED' ? 'text-bg-success' : 'text-bg-secondary'">
                    {{ t(sale.status) }}
                  </span>
                </td>
                <td class="text-end text-md-start text-nowrap">
                  <button
                    class="btn btn-link btn-sm p-0"
                    style="font-size: 12px"
                    type="button"
                    @click.stop="selectedId = sale.id"
                  >
                    {{ t('View details →') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Details pop-up -->
    <Teleport to="body">
      <div
        v-if="selectedSale"
        class="modal d-block sales-backdrop"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        @click.self="selectedId = null"
      >
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" style="max-width: 480px; width: 92vw">
          <div class="modal-content bg-white shadow-lg border rounded-3 overflow-hidden">
            <div class="modal-header bg-white px-4 py-3">
              <h5 class="modal-title fw-bold mb-0">{{ t('Receipt') }} {{ receipt(selectedSale) }}</h5>
              <button type="button" class="btn-close" :aria-label="t('Close')" @click="selectedId = null"></button>
            </div>
            <div class="modal-body bg-white p-4">
              <div class="d-flex justify-content-between flex-wrap gap-1 small text-muted mb-3">
                <span>{{ formatDate(selectedSale.saleDate) }}</span>
                <span>{{ t('Staff ID') }}: {{ selectedSale.createdById }}</span>
              </div>
              <div class="small mb-3">
                <span class="text-muted">{{ t('Payment method') }}:</span>
                {{ paymentMethodLabel(selectedSale.paymentMethod) }}
              </div>
              <p v-if="selectedSale.items.length === 0" class="text-muted small mb-0">
                {{ t('No item details recorded for this sale.') }}
              </p>
              <table v-else class="table table-sm align-middle mb-0">
                <thead>
                  <tr class="text-muted small">
                    <th>{{ t('Item') }}</th>
                    <th class="text-center">{{ t('Qty') }}</th>
                    <th class="text-end">{{ t('Subtotal') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in selectedSale.items" :key="item.id">
                    <td style="font-size: 13px">
                      {{ productName(item.productId) }}
                      <small class="text-muted d-block">{{ money(item.unitPrice) }} {{ t('each') }}</small>
                    </td>
                    <td class="text-center" style="font-size: 13px">{{ item.quantity }}</td>
                    <td class="text-end" style="font-size: 13px">{{ money(item.subtotal) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="modal-footer bg-white px-4 py-3 justify-content-between">
              <strong>{{ t('Total') }} {{ money(selectedSale.totalAmount) }}</strong>
              <button type="button" class="btn btn-outline-secondary" @click="selectedId = null">{{ t('Close') }}</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.sales-page {
  max-width: 1000px;
}

.page-title {
  font-size: 22px;
}

.summary-number {
  color: #172b4d;
  font-size: 26px;
}

th,
td {
  padding: 12px 10px;
}

tbody tr[role='button'] {
  cursor: pointer;
}

.sales-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1055;
  background: rgba(0, 0, 0, 0.45);
}

@media (min-width: 768px) {
  .page-title {
    font-size: 26px;
  }
  .summary-number {
    font-size: 28px;
  }
}
</style>
