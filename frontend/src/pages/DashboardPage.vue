<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { productsApi } from '@/api/products'
import { salesApi } from '@/api/sales'
import { usersApi, type UserSummary } from '@/api/users'
import { fetchAllPages } from '@/api/pagination'
import { locale, useI18n } from '@/i18n'
import type { Product, Sale } from '@/types'
import RevenueTrendChart from '@/components/RevenueTrendChart.vue'

type TrendPeriod = 'daily' | 'weekly' | 'monthly'

const { t } = useI18n()
const products = ref<Product[]>([])
const sales = ref<Sale[]>([])
const users = ref<UserSummary[]>([])
const status = ref<'loading' | 'success' | 'error'>('loading')
const error = ref<string | null>(null)
const trendPeriod = ref<TrendPeriod>('daily')

function localDayKey(date: Date) {
  const part = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`
}

function startOfWeek(date: Date) {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

const completedSales = computed(() => sales.value.filter((sale) => sale.status === 'COMPLETED'))
const activeProducts = computed(() => products.value.filter((product) => product.active))
const lowStockProducts = computed(() =>
  activeProducts.value
    .filter((product) => product.stockQuantity <= product.lowStockThreshold)
    .sort((a, b) => a.stockQuantity - b.stockQuantity),
)

const todaySales = computed(() => {
  const today = localDayKey(new Date())
  return completedSales.value.filter((sale) => localDayKey(new Date(sale.saleDate)) === today)
})

const todayRevenue = computed(() =>
  todaySales.value.reduce((sum, sale) => sum + sale.totalAmount, 0),
)

const recentSales = computed(() =>
  [...sales.value].sort((a, b) => b.saleDate.localeCompare(a.saleDate)).slice(0, 6),
)

function cashierName(sale: Sale) {
  return users.value.find((user) => user.id === sale.createdById)?.name ?? sale.createdById
}

function money(amount: number) {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(value: string) {
  return new Date(value).toLocaleString(locale.value === 'kh' ? 'km-KH' : 'en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function bucketsForPeriod() {
  const count = trendPeriod.value === 'daily' ? 7 : trendPeriod.value === 'weekly' ? 8 : 12
  const today = new Date()
  return Array.from({ length: count }, (_, index) => {
    if (trendPeriod.value === 'monthly') {
      return new Date(today.getFullYear(), today.getMonth() - (count - index - 1), 1)
    }
    const date = trendPeriod.value === 'weekly' ? startOfWeek(today) : new Date(today)
    date.setDate(date.getDate() - (count - index - 1) * (trendPeriod.value === 'weekly' ? 7 : 1))
    date.setHours(0, 0, 0, 0)
    return date
  })
}

const revenuePoints = computed(() => {
  const buckets = bucketsForPeriod()
  return buckets.map((date) => {
    let amount = 0
    for (const sale of completedSales.value) {
      const saleDate = new Date(sale.saleDate)
      const matches = trendPeriod.value === 'monthly'
        ? saleDate.getFullYear() === date.getFullYear() && saleDate.getMonth() === date.getMonth()
        : trendPeriod.value === 'weekly'
          ? localDayKey(startOfWeek(saleDate)) === localDayKey(date)
          : localDayKey(saleDate) === localDayKey(date)
      if (matches) amount += sale.totalAmount
    }
    return {
      label: date.toLocaleDateString(locale.value === 'kh' ? 'km-KH' : 'en-US', {
        ...(trendPeriod.value === 'daily' ? { weekday: 'short' as const } : { month: 'short' as const }),
        ...(trendPeriod.value !== 'monthly' ? { day: 'numeric' as const } : {}),
      }),
      amount,
    }
  })
})

const revenueLabels = computed(() => revenuePoints.value.map((point) => point.label))
const revenueAmounts = computed(() => revenuePoints.value.map((point) => point.amount))

async function loadDashboard() {
  status.value = 'loading'
  error.value = null
  try {
    const [productList, saleList, userList] = await Promise.all([
      fetchAllPages((query) => productsApi.list(query)),
      fetchAllPages((query) => salesApi.list(query)),
      fetchAllPages((query) => usersApi.list(query)),
    ])
    products.value = productList
    sales.value = saleList
    users.value = userList
    status.value = 'success'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('Could not load dashboard data.')
    status.value = 'error'
  }
}

onMounted(loadDashboard)
</script>

<template>
  <section class="dashboard-page">
    <header class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-end gap-2 mb-4">
      <div>
        <h1 class="page-title mb-1">{{ t('Dashboard') }}</h1>
        <p class="text-muted mb-0">{{ t('Business overview') }}</p>
      </div>
      <RouterLink class="btn btn-primary" to="/new-sale">{{ t('Start a sale') }}</RouterLink>
    </header>

    <p v-if="status === 'loading'" class="text-muted py-4" role="status">{{ t('Loading dashboard...') }}</p>
    <div v-else-if="status === 'error'" class="alert alert-danger" role="alert">
      <p class="mb-2">{{ error }}</p>
      <button class="btn btn-sm btn-outline-danger" type="button" @click="loadDashboard">{{ t('Try again') }}</button>
    </div>

    <template v-else>
      <div class="row g-3 mb-4">
        <div class="col-6 col-xl-3">
          <article class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Active products') }}</span>
              <strong class="metric-value d-block">{{ activeProducts.length.toLocaleString() }}</strong>
            </div>
          </article>
        </div>
        <div class="col-6 col-xl-3">
          <article class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t("Today's completed sales") }}</span>
              <strong class="metric-value d-block">{{ todaySales.length.toLocaleString() }}</strong>
            </div>
          </article>
        </div>
        <div class="col-6 col-xl-3">
          <article class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t("Today's revenue") }}</span>
              <strong class="metric-value d-block">{{ money(todayRevenue) }}</strong>
            </div>
          </article>
        </div>
        <div class="col-6 col-xl-3">
          <article class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <span class="text-muted small">{{ t('Low-stock products') }}</span>
              <strong class="metric-value d-block">{{ lowStockProducts.length.toLocaleString() }}</strong>
            </div>
          </article>
        </div>
      </div>

      <section class="card border-0 shadow-sm mb-4" aria-labelledby="revenue-heading">
        <div class="card-body">
          <div class="d-flex flex-column flex-sm-row justify-content-between gap-3 mb-3">
            <div>
              <h2 id="revenue-heading" class="section-title mb-1">{{ t('Revenue overview') }}</h2>
              <p class="text-muted small mb-0">{{ t('Completed sales only') }}</p>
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
          <div v-if="completedSales.length === 0" class="empty-chart text-muted">
            {{ t('No completed sales to chart yet.') }}
          </div>
          <template v-else>
            <RevenueTrendChart
              :labels="revenueLabels"
              :amounts="revenueAmounts"
              :format-amount="money"
              :chart-label="t('Revenue trend chart')"
            />
          </template>
        </div>
      </section>

      <div class="row g-3">
        <section class="col-12 col-xl-5" aria-labelledby="low-stock-heading">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h2 id="low-stock-heading" class="section-title mb-0">{{ t('Low-stock preview') }}</h2>
                <RouterLink to="/alerts" class="btn btn-sm btn-outline-primary">{{ t('View all') }}</RouterLink>
              </div>
              <p v-if="lowStockProducts.length === 0" class="text-muted small mb-0">
                {{ t('No products are low on stock.') }}
              </p>
              <template v-else>
                <div class="table-responsive d-none d-md-block">
                  <table class="table table-sm align-middle mb-0">
                    <thead>
                      <tr><th>{{ t('Product') }}</th><th>{{ t('SKU') }}</th><th>{{ t('Current stock') }}</th><th>{{ t('Status') }}</th></tr>
                    </thead>
                    <tbody>
                      <tr v-for="product in lowStockProducts.slice(0, 6)" :key="product.id">
                        <td><RouterLink :to="{ name: 'product-detail', params: { id: product.id } }">{{ product.name }}</RouterLink></td>
                        <td>{{ product.sku }}</td>
                        <td>{{ product.stockQuantity }}</td>
                        <td><span class="badge" :class="product.stockQuantity === 0 ? 'text-bg-danger' : 'text-bg-warning'">
                          {{ product.stockQuantity === 0 ? t('Out of stock') : t('Low stock') }}
                        </span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="d-md-none d-flex flex-column gap-2 dashboard-mobile-low-stock">
                  <article
                    v-for="product in lowStockProducts.slice(0, 6)"
                    :key="product.id"
                    class="card border rounded-3 p-3"
                  >
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <RouterLink
                        :to="{ name: 'product-detail', params: { id: product.id } }"
                        class="fw-semibold text-decoration-none text-break"
                      >{{ product.name }}</RouterLink>
                      <span class="badge text-nowrap" :class="product.stockQuantity === 0 ? 'text-bg-danger' : 'text-bg-warning'">
                        {{ product.stockQuantity === 0 ? t('Out of stock') : t('Low stock') }}
                      </span>
                    </div>
                    <div class="d-flex justify-content-between gap-2 mt-2 small">
                      <span class="text-muted text-break">{{ t('SKU') }}: {{ product.sku }}</span>
                      <span class="text-nowrap">{{ t('Current stock') }}: <strong>{{ product.stockQuantity }}</strong></span>
                    </div>
                  </article>
                </div>
              </template>
            </div>
          </div>
        </section>

        <section class="col-12 col-xl-7" aria-labelledby="recent-sales-heading">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h2 id="recent-sales-heading" class="section-title mb-0">{{ t('Recent sales') }}</h2>
                <RouterLink to="/sales" class="btn btn-sm btn-outline-primary">{{ t('View all') }}</RouterLink>
              </div>
              <p v-if="recentSales.length === 0" class="text-muted small mb-0">{{ t('No sales have been recorded yet.') }}</p>
              <template v-else>
                <div class="table-responsive d-none d-md-block">
                  <table class="table table-sm align-middle mb-0">
                    <thead>
                      <tr><th>{{ t('Receipt') }}</th><th>{{ t('Date & time') }}</th><th>{{ t('Cashier') }}</th><th class="text-end">{{ t('Total') }}</th></tr>
                    </thead>
                    <tbody>
                      <tr v-for="sale in recentSales" :key="sale.id">
                        <td><RouterLink :to="{ name: 'sale', query: { saleId: sale.id } }">#{{ sale.saleNumber }}</RouterLink></td>
                        <td class="text-nowrap">{{ formatDate(sale.saleDate) }}</td>
                        <td>{{ cashierName(sale) }}</td>
                        <td class="text-end">{{ money(sale.totalAmount) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="d-md-none d-flex flex-column gap-2 dashboard-mobile-sales">
                  <RouterLink
                    v-for="sale in recentSales"
                    :key="sale.id"
                    :to="{ name: 'sale', query: { saleId: sale.id } }"
                    class="card border rounded-3 p-3 text-decoration-none text-dark"
                  >
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                      <strong class="fs-5">{{ money(sale.totalAmount) }}</strong>
                      <span class="badge" :class="sale.status === 'COMPLETED' ? 'text-bg-success' : 'text-bg-secondary'">
                        {{ t(sale.status) }}
                      </span>
                    </div>
                    <div class="small text-muted mb-1">{{ formatDate(sale.saleDate) }}</div>
                    <div class="d-flex justify-content-between align-items-center gap-2 small">
                      <span class="text-nowrap">#{{ sale.saleNumber.slice(0, 8) }}</span>
                      <span class="small text-muted text-truncate dashboard-cashier-name">{{ cashierName(sale) }}</span>
                    </div>
                  </RouterLink>
                </div>
              </template>
            </div>
          </div>
        </section>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard-page {
  max-width: 1240px;
  margin: 0 auto;
}

.page-title {
  color: #172b4d;
  font-size: 26px;
  font-weight: 700;
}

.section-title {
  color: #172b4d;
  font-size: 17px;
  font-weight: 650;
}

.metric-value {
  margin-top: 6px;
  color: #172b4d;
  font-size: clamp(20px, 3vw, 29px);
  font-weight: 700;
}

.empty-chart {
  display: grid;
  min-height: 190px;
  place-items: center;
  border-radius: 8px;
  background: #f7f9fc;
}

.dashboard-cashier-name {
  min-width: 0;
  text-align: right;
}

</style>
