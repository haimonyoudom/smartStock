<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { productsApi } from '@/api/products'
import { salesApi } from '@/api/sales'
import { usersApi, type UserSummary } from '@/api/users'
import { normalizePaginatedResponse } from '@/api/pagination'
import PaginationControls from '@/components/PaginationControls.vue'
import RevenueTrendChart from '@/components/RevenueTrendChart.vue'
import { useAuthStore } from '@/stores/auth'
import type { PaymentMethod, Sale } from '@/types'
import { locale, useI18n } from '@/i18n'

type TrendPeriod = 'daily' | 'weekly' | 'monthly'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const sales = ref<Sale[]>([])
const total = ref(0)
const productNames = ref<Record<string, string>>({})
const users = ref<UserSummary[]>([])
const usersLoaded = ref(false)
const status = ref<'loading' | 'success' | 'error'>('loading')
const error = ref<string | null>(null)
const usersError = ref<string | null>(null)
let activeSalesRequest = 0

// Draft inputs vs. the filter that is actually applied (Apply button)
const fromDraft = ref('')
const toDraft = ref('')
const paymentMethodDraft = ref('')
const searchDraft = ref('')
const applied = ref({ from: '', to: '', paymentMethod: '', search: '' })
const selectedId = ref<string | null>(null)
const showAllReceiptItems = ref(false)
const mobileSalesList = ref<HTMLElement | null>(null)
const cashierNamesThatFit = ref(new Set<string>())
const trendPeriod = ref<TrendPeriod>('daily')
const page = ref(1)
const pageSize = 10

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
      return (!applied.value.paymentMethod
        || (applied.value.paymentMethod === '__not_recorded__'
          ? !sale.paymentMethod
          : sale.paymentMethod === applied.value.paymentMethod))
        && (!applied.value.search
          || `${sale.saleNumber} ${sale.id} ${cashierName(sale)}`.toLocaleLowerCase().includes(applied.value.search))
    }),
)
const visibleSales = computed(() => filteredSales.value)

const completedSales = computed(() => filteredSales.value.filter((sale) => sale.status === 'COMPLETED'))

const totalRevenue = computed(
  () => Math.round(completedSales.value.reduce((sum, sale) => sum + sale.totalAmount, 0) * 100) / 100,
)
const averageTransaction = computed(
  () => completedSales.value.length ? totalRevenue.value / completedSales.value.length : 0,
)
const todayRevenue = computed(() => {
  const today = dayKey(new Date().toISOString())
  return sales.value
    .filter((sale) => sale.status === 'COMPLETED' && dayKey(sale.saleDate) === today)
    .reduce((sum, sale) => sum + sale.totalAmount, 0)
})

function weekStart(date: Date) {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

const trendPoints = computed(() => {
  const count = trendPeriod.value === 'daily' ? 7 : trendPeriod.value === 'weekly' ? 8 : 12
  const today = new Date()
  const buckets = Array.from({ length: count }, (_, index) => {
    if (trendPeriod.value === 'monthly') return new Date(today.getFullYear(), today.getMonth() - (count - index - 1), 1)
    const date = trendPeriod.value === 'weekly' ? weekStart(today) : new Date(today)
    date.setDate(date.getDate() - (count - index - 1) * (trendPeriod.value === 'weekly' ? 7 : 1))
    date.setHours(0, 0, 0, 0)
    return date
  })
  return buckets.map((date) => {
    const amount = completedSales.value.reduce((sum, sale) => {
      const saleDate = new Date(sale.saleDate)
      const matches = trendPeriod.value === 'monthly'
        ? saleDate.getFullYear() === date.getFullYear() && saleDate.getMonth() === date.getMonth()
        : trendPeriod.value === 'weekly'
          ? localDateInput(weekStart(saleDate)) === localDateInput(date)
          : dayKey(sale.saleDate) === localDateInput(date)
      return matches ? sum + sale.totalAmount : sum
    }, 0)
    return {
      amount,
      label: date.toLocaleDateString(locale.value === 'kh' ? 'km-KH' : 'en-US', {
        ...(trendPeriod.value === 'daily' ? { weekday: 'short' as const } : { month: 'short' as const }),
        ...(trendPeriod.value !== 'monthly' ? { day: 'numeric' as const } : {}),
      }),
    }
  })
})

const trendLabels = computed(() => trendPoints.value.map((point) => point.label))
const trendAmounts = computed(() => trendPoints.value.map((point) => point.amount))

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

const selectedSale = computed(() => sales.value.find((s) => s.id === selectedId.value) ?? null)

async function loadSaleProductNames(sale: Sale | null) {
  if (!sale || typeof productsApi.get !== 'function') return
  const missingIds = [...new Set(sale.items.map((item) => item.productId))]
    .filter((id) => !(id in productNames.value))
  if (missingIds.length === 0) return

  const loaded = await Promise.allSettled(missingIds.map((id) => productsApi.get(id)))
  const nextNames = { ...productNames.value }
  for (const result of loaded) {
    if (result.status === 'fulfilled') {
      nextNames[result.value.id] = result.value.name
    }
  }
  productNames.value = nextNames
}

async function loadSales() {
  const requestId = ++activeSalesRequest
  status.value = 'loading'
  error.value = null
  usersError.value = null
  try {
    const response = normalizePaginatedResponse(
      await salesApi.list({
        page: page.value,
        pageSize,
        sortOrder: 'desc',
        from: applied.value.from ? new Date(`${applied.value.from}T00:00:00`).toISOString() : undefined,
        to: applied.value.to ? new Date(`${applied.value.to}T23:59:59.999`).toISOString() : undefined,
      }),
      page.value,
      pageSize,
    )
    if (requestId !== activeSalesRequest) return
    sales.value = response.items
    total.value = response.total
    page.value = response.page

    if (auth.currentUser?.role === 'OWNER' && !usersLoaded.value) {
      try {
        const usersResponse = normalizePaginatedResponse(
          await usersApi.list({ page: 1, pageSize: 100 }),
          1,
          100,
        )
        if (requestId !== activeSalesRequest) return
        users.value = usersResponse.items
        usersLoaded.value = true
      } catch (cause) {
        if (requestId !== activeSalesRequest) return
        usersError.value = cause instanceof Error ? cause.message : t('Could not load cashier names.')
      }
    } else if (auth.currentUser?.role !== 'OWNER') {
      users.value = []
      usersLoaded.value = false
    }
    status.value = 'success'
    void loadSaleProductNames(selectedSale.value)
  } catch (e) {
    if (requestId !== activeSalesRequest) return
    error.value = e instanceof Error ? e.message : t('Could not load sales.')
    status.value = 'error'
  }
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  void loadSales()
}

function applyFilters() {
  if (rangeInvalid.value) return
  applied.value = {
    from: fromDraft.value,
    to: toDraft.value,
    paymentMethod: paymentMethodDraft.value,
    search: searchDraft.value.trim().toLocaleLowerCase(),
  }
  page.value = 1
  void loadSales()
}

function clearFilters() {
  fromDraft.value = ''
  toDraft.value = ''
  paymentMethodDraft.value = ''
  searchDraft.value = ''
  applied.value = { from: '', to: '', paymentMethod: '', search: '' }
  page.value = 1
  void loadSales()
}

function localDateInput(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function setDatePreset(period: TrendPeriod) {
  const to = new Date()
  let from: Date
  if (period === 'daily') {
    from = new Date(to)
    from.setDate(from.getDate() - 6)
  } else if (period === 'weekly') {
    from = weekStart(to)
    from.setDate(from.getDate() - 49)
  } else {
    from = new Date(to.getFullYear(), to.getMonth() - 11, 1)
  }
  fromDraft.value = localDateInput(from)
  toDraft.value = localDateInput(to)
  applyFilters()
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

function shortReceipt(sale: Sale) {
  return `#${sale.saleNumber.slice(0, 8)}`
}

function productName(productId: string) {
  return productNames.value[productId] ?? t('Unknown product')
}

function cashierName(sale: Sale) {
  if (sale.createdById === auth.currentUser?.id) return auth.currentUser.name
  return users.value.find((user) => user.id === sale.createdById)?.name ?? sale.createdById
}

function updateMobileCashierNames() {
  const list = mobileSalesList.value
  if (!list) return

  const fittingNames = new Set<string>()
  for (const element of list.querySelectorAll<HTMLElement>('[data-cashier-sale-id]')) {
    const saleId = element.dataset.cashierSaleId
    const availableWidth = element.parentElement?.clientWidth ?? 0
    if (saleId && availableWidth > 0 && element.scrollWidth <= availableWidth) {
      fittingNames.add(saleId)
    }
  }
  cashierNamesThatFit.value = fittingNames
}

function openDetails(saleId: string) {
  showAllReceiptItems.value = false
  selectedId.value = saleId
  void loadSaleProductNames(sales.value.find((s) => s.id === saleId) ?? null)
  void router.replace({ query: { ...route.query, saleId } })
}

function closeDetails() {
  selectedId.value = null
  showAllReceiptItems.value = false
  if (route.query.saleId) {
    const query = { ...route.query }
    delete query.saleId
    void router.replace({ query })
  }
}

function printReceipt() {
  window.print()
}

watch(
  () => route.query.saleId,
  (saleId) => {
    selectedId.value = typeof saleId === 'string' ? saleId : null
    showAllReceiptItems.value = false
  },
  { immediate: true },
)

watch([filteredSales, users], updateMobileCashierNames, { flush: 'post' })

onMounted(() => {
  window.addEventListener('resize', updateMobileCashierNames)
  void loadSales()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateMobileCashierNames)
})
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
          <div class="btn-group btn-group-sm mt-2" role="group" :aria-label="t('Quick date range')">
            <button class="btn btn-outline-secondary" type="button" @click="setDatePreset('daily')">{{ t('Daily') }}</button>
            <button class="btn btn-outline-secondary" type="button" @click="setDatePreset('weekly')">{{ t('Weekly') }}</button>
            <button class="btn btn-outline-secondary" type="button" @click="setDatePreset('monthly')">{{ t('Monthly') }}</button>
          </div>
        </div>
        <form class="row g-2 align-items-end" @submit.prevent="applyFilters">
          <div class="col-12 col-sm-auto">
            <label for="sales-search" class="form-label text-muted mb-1" style="font-size: 11px">{{ t('Search transactions') }}</label>
            <input id="sales-search" v-model="searchDraft" class="form-control" type="search" :placeholder="t('Receipt or cashier')" />
          </div>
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
      <div v-if="usersError" class="alert alert-warning py-2 small" role="status">
        {{ t('Cashier names could not be loaded.') }} {{ usersError }}
      </div>
      <!-- Summary cards -->
      <div class="row g-3 mb-3">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t("Today's revenue") }}</span>
              <strong class="d-block summary-number">{{ money(todayRevenue) }}</strong>
            </div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">
                {{ t(auth.currentUser?.role === 'OWNER' ? 'Total business revenue' : 'Personal sales total') }}
              </span>
              <strong class="d-block summary-number">{{ money(totalRevenue) }}</strong>
            </div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Completed receipts') }}</span>
              <strong class="d-block summary-number">{{ completedSales.length.toLocaleString() }}</strong>
            </div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Average transaction') }}</span>
              <strong class="d-block summary-number">{{ money(averageTransaction) }}</strong>
            </div>
          </div>
        </div>
      </div>
      <section class="card border-0 shadow-sm mb-3" aria-labelledby="sales-trend-heading">
        <div class="card-body">
          <div class="d-flex flex-column flex-sm-row justify-content-between gap-2 mb-3">
            <div>
              <h2 id="sales-trend-heading" class="mb-1" style="font-size: 16px; color: #172b4d">{{ t('Revenue trend') }}</h2>
              <p class="text-muted small mb-0">{{ t('Completed sales in the selected filters') }}</p>
            </div>
            <label class="small">
              <span class="visually-hidden">{{ t('Revenue interval') }}</span>
              <select v-model="trendPeriod" class="form-select form-select-sm">
                <option value="daily">{{ t('Daily') }}</option>
                <option value="weekly">{{ t('Weekly') }}</option>
                <option value="monthly">{{ t('Monthly') }}</option>
              </select>
            </label>
          </div>
          <div v-if="completedSales.length === 0" class="empty-trend text-muted">
            {{ t('No completed sales to chart yet.') }}
          </div>
          <template v-else>
            <RevenueTrendChart
              :labels="trendLabels"
              :amounts="trendAmounts"
              :format-amount="money"
              :chart-label="t('Revenue trend chart')"
            />
          </template>
        </div>
      </section>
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

        <template v-else>
          <div class="table-responsive d-none d-md-block">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th class="text-uppercase text-muted small">{{ t('Date & time') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Receipt') }}</th>
                  <th class="text-uppercase text-muted small d-none d-sm-table-cell">{{ t('Cashier') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Payment method') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Total') }}</th>
                  <th class="text-uppercase text-muted small">{{ t('Status') }}</th>
                  <th class="text-uppercase text-muted small text-end text-md-start">{{ t('Details') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="sale in visibleSales" :key="sale.id" role="button" @click="openDetails(sale.id)">
                  <td class="text-nowrap" style="font-size: 13px">{{ formatDate(sale.saleDate) }}</td>
                  <td style="font-size: 13px">{{ receipt(sale) }}</td>
                  <td class="d-none d-sm-table-cell text-truncate" style="font-size: 13px; max-width: 150px" :title="cashierName(sale)">
                    {{ cashierName(sale) }}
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
                      @click.stop="openDetails(sale.id)"
                    >
                      {{ t('View details →') }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div ref="mobileSalesList" class="d-md-none d-flex flex-column gap-2">
            <article
              v-for="sale in visibleSales"
              :key="sale.id"
              class="card border-0 shadow-sm p-3 mobile-sale-card"
              role="button"
              tabindex="0"
              @click="openDetails(sale.id)"
              @keydown.enter.prevent="openDetails(sale.id)"
              @keydown.space.prevent="openDetails(sale.id)"
            >
              <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                <strong class="fs-5 text-dark">{{ money(sale.totalAmount) }}</strong>
                <span class="badge" :class="sale.status === 'COMPLETED' ? 'text-bg-success' : 'text-bg-secondary'">
                  {{ t(sale.status) }}
                </span>
              </div>
              <div class="small text-muted mb-1">{{ formatDate(sale.saleDate) }}</div>
              <div class="d-flex justify-content-between align-items-center gap-2 small">
                <span class="text-nowrap">{{ shortReceipt(sale) }}</span>
                <span v-if="sale.paymentMethod" class="text-end text-truncate">
                  {{ paymentMethodLabel(sale.paymentMethod) }}
                </span>
                <span v-else class="text-muted" :title="t('Not recorded')">—</span>
              </div>
              <div class="mobile-cashier-slot">
                <span
                  class="small text-muted mobile-cashier-name"
                  :class="{ 'mobile-cashier-name-visible': cashierNamesThatFit.has(sale.id) }"
                  :data-cashier-sale-id="sale.id"
                  :aria-hidden="!cashierNamesThatFit.has(sale.id)"
                >
                  {{ cashierName(sale) }}
                </span>
              </div>
            </article>
          </div>
        </template>
        <PaginationControls
          v-if="total > 0"
          class="p-3"
          :page="page"
          :page-size="pageSize"
          :total="total"
          item-label="sales"
          aria-label="Sales pages"
          @update:page="onPageChange"
        />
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
        @click.self="closeDetails"
      >
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" style="max-width: 480px; width: 92vw">
          <div class="modal-content bg-white shadow-lg border rounded-3 overflow-hidden">
            <div class="modal-header bg-white px-4 py-3">
              <h5 class="modal-title fw-bold mb-0">{{ t('Receipt') }} {{ receipt(selectedSale) }}</h5>
              <button type="button" class="btn-close" :aria-label="t('Close')" @click="closeDetails"></button>
            </div>
            <div class="modal-body bg-white p-4">
              <div class="d-flex justify-content-between flex-wrap gap-1 small text-muted mb-3">
                <span>{{ formatDate(selectedSale.saleDate) }}</span>
                <span>{{ t('Cashier') }}: {{ cashierName(selectedSale) }}</span>
              </div>
              <div class="d-flex flex-wrap gap-2 small mb-3">
                <span class="badge" :class="selectedSale.status === 'COMPLETED' ? 'text-bg-success' : 'text-bg-secondary'">
                  {{ t(selectedSale.status) }}
                </span>
                <span>{{ t('Payment method') }}: {{ paymentMethodLabel(selectedSale.paymentMethod) }}</span>
              </div>
              <p v-if="selectedSale.items.length === 0" class="text-muted small mb-0">
                {{ t('No item details recorded for this sale.') }}
              </p>
              <table
                v-else
                class="table table-sm align-middle mb-0 receipt-items-table"
                :class="{ 'receipt-items-expanded': showAllReceiptItems }"
              >
                <thead>
                  <tr class="text-muted small">
                    <th>{{ t('Item') }}</th>
                    <th class="text-center">{{ t('Qty') }}</th>
                    <th class="text-end">{{ t('Subtotal') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(item, index) in selectedSale.items"
                    :key="item.id"
                    :class="{
                      'receipt-item-mobile-overflow': index >= 5,
                      'receipt-item-tablet-overflow': index >= 10,
                    }"
                  >
                    <td style="font-size: 13px">
                      {{ productName(item.productId) }}
                      <small class="text-muted d-block">{{ money(item.unitPrice) }} {{ t('each') }}</small>
                    </td>
                    <td class="text-center" style="font-size: 13px">{{ item.quantity }}</td>
                    <td class="text-end" style="font-size: 13px">{{ money(item.subtotal) }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-if="selectedSale.items.length > 5" class="no-print">
                <button
                  class="btn btn-link btn-sm px-0 receipt-items-toggle receipt-items-toggle-mobile"
                  type="button"
                  :aria-expanded="showAllReceiptItems"
                  @click="showAllReceiptItems = !showAllReceiptItems"
                >
                  {{ showAllReceiptItems ? t('Show fewer items') : `${t('Show all items')} (${selectedSale.items.length})` }}
                </button>
                <button
                  v-if="selectedSale.items.length > 10"
                  class="btn btn-link btn-sm px-0 receipt-items-toggle receipt-items-toggle-tablet"
                  type="button"
                  :aria-expanded="showAllReceiptItems"
                  @click="showAllReceiptItems = !showAllReceiptItems"
                >
                  {{ showAllReceiptItems ? t('Show fewer items') : `${t('Show all items')} (${selectedSale.items.length})` }}
                </button>
              </div>
            </div>
            <div class="modal-footer bg-white px-4 py-3 justify-content-between">
              <strong>{{ t('Total') }} {{ money(selectedSale.totalAmount) }}</strong>
              <div class="d-flex gap-2">
                <button class="btn btn-outline-primary no-print" type="button" @click="printReceipt">{{ t('Print receipt') }}</button>
                <button type="button" class="btn btn-outline-secondary no-print" @click="closeDetails">{{ t('Close') }}</button>
              </div>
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

.mobile-sale-card {
  cursor: pointer;
}

.mobile-sale-card:focus-visible {
  outline: 2px solid #3867ed;
  outline-offset: 2px;
}

.mobile-cashier-slot {
  position: relative;
  width: 100%;
  min-width: 0;
}

.mobile-cashier-name {
  position: absolute;
  visibility: hidden;
  white-space: nowrap;
}

.mobile-cashier-name-visible {
  position: static;
  display: block;
  visibility: visible;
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

@media (min-width: 768px) and (max-width: 1199.98px) {
  .receipt-items-table:not(.receipt-items-expanded) .receipt-item-tablet-overflow {
    display: none;
  }
  .receipt-items-toggle-tablet {
    display: inline-block;
  }
}

@media print {
  :global(body *) {
    visibility: hidden !important;
  }
  .sales-backdrop,
  .sales-backdrop * {
    visibility: visible !important;
  }
  .sales-backdrop {
    position: absolute;
    inset: 0;
    background: #fff;
  }

  :deep(.revenue-chart-container) {
    height: 170px;
  }

  .empty-trend {
    display: grid;
    min-height: 170px;
    place-items: center;
    border-radius: 8px;
    background: #f7f9fc;
  }
  .sales-backdrop .modal-dialog {
    width: 100% !important;
    max-width: none !important;
    margin: 0;
  }
  .sales-backdrop .modal-content {
    border: 0 !important;
    box-shadow: none !important;
  }
  .no-print {
    display: none !important;
  }
  .receipt-items-table tr.receipt-item-mobile-overflow,
  .receipt-items-table tr.receipt-item-tablet-overflow {
    display: table-row !important;
  }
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
