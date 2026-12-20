import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SalesPage from './SalesPage.vue'
import { useAuthStore } from '@/stores/auth'
import { setLocale } from '@/i18n'

const productsApi = vi.hoisted(() => ({ list: vi.fn() }))
const salesApi = vi.hoisted(() => ({ list: vi.fn() }))
const usersApi = vi.hoisted(() => ({ list: vi.fn() }))

vi.mock('@/api/products', () => ({ productsApi }))
vi.mock('@/api/sales', () => ({ salesApi }))
vi.mock('@/api/users', () => ({ usersApi }))
vi.mock('@/components/RevenueTrendChart.vue', () => ({
  default: { template: '<div />' },
}))

const sale = {
  id: 'sale-a',
  saleNumber: 'SALE-001',
  businessId: 'business-a',
  saleDate: '2026-12-13T00:00:00.000Z',
  totalAmount: 39,
  paymentMethod: 'CASH',
  createdById: 'owner-a',
  status: 'COMPLETED',
  items: Array.from({ length: 12 }, (_, index) => ({
    id: `item-${index}`,
    saleId: 'sale-a',
    productId: 'product-a',
    quantity: 1,
    unitPrice: 3.25,
    subtotal: 3.25,
  })),
}

describe('SalesPage receipt details', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    setLocale('en')
    productsApi.list.mockResolvedValue({ items: [{
      id: 'product-a',
      name: 'Coffee',
      sku: 'COF-1',
      sellingPrice: 3.25,
      stockQuantity: 5,
      lowStockThreshold: 1,
      active: true,
    }], total: 1, page: 1, pageSize: 100 })
    salesApi.list.mockResolvedValue({ items: [sale], total: 1, page: 1, pageSize: 100 })
    usersApi.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 100 })
  })

  it('collapses long history receipts at mobile and tablet limits and can expand them', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.currentUser = {
      id: 'owner-a',
      businessId: 'business-a',
      name: 'Owner',
      email: 'owner@test.local',
      role: 'OWNER',
      active: true,
      business: { id: 'business-a', name: 'Test Shop', businessType: 'Retail' },
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/sales', component: SalesPage }],
    })
    await router.push({ path: '/sales', query: { saleId: sale.id } })
    await router.isReady()
    const wrapper = mount(SalesPage, {
      attachTo: document.body,
      global: { plugins: [pinia, router] },
    })

    try {
      await flushPromises()
      const table = document.body.querySelector('.receipt-items-table')
      expect(table).not.toBeNull()
      const rows = table?.querySelectorAll('tbody tr')
      expect(rows).toHaveLength(12)
      expect(rows?.[4]?.classList.contains('receipt-item-mobile-overflow')).toBe(false)
      expect(rows?.[5]?.classList.contains('receipt-item-mobile-overflow')).toBe(true)
      expect(rows?.[9]?.classList.contains('receipt-item-tablet-overflow')).toBe(false)
      expect(rows?.[10]?.classList.contains('receipt-item-tablet-overflow')).toBe(true)

      const mobileToggle = document.body.querySelector<HTMLButtonElement>('.receipt-items-toggle-mobile')
      expect(mobileToggle?.textContent).toContain('Show all items (12)')
      mobileToggle?.click()
      await flushPromises()
      expect(table?.classList.contains('receipt-items-expanded')).toBe(true)
      expect(mobileToggle?.textContent).toContain('Show fewer items')

      mobileToggle?.click()
      await flushPromises()
      expect(table?.classList.contains('receipt-items-expanded')).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('renders compact mobile cards with a short receipt id and opens details on click', async () => {
    salesApi.list.mockResolvedValue([{ ...sale, saleNumber: '123456789', paymentMethod: null }])
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.currentUser = {
      id: 'owner-a',
      businessId: 'business-a',
      name: 'Owner',
      email: 'owner@test.local',
      role: 'OWNER',
      active: true,
      business: { id: 'business-a', name: 'Test Shop', businessType: 'Retail' },
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/sales', component: SalesPage }],
    })
    await router.push('/sales')
    await router.isReady()
    const wrapper = mount(SalesPage, {
      attachTo: document.body,
      global: { plugins: [pinia, router] },
    })

    try {
      await flushPromises()
      const card = document.body.querySelector<HTMLElement>('.mobile-sale-card')
      expect(card).not.toBeNull()
      expect(card?.parentElement?.classList.contains('d-md-none')).toBe(true)
      expect(card?.textContent).toContain('$39.00')
      expect(card?.textContent).toContain('COMPLETED')
      expect(card?.textContent).toContain('#12345678')
      const notRecorded = card?.querySelector('.text-muted[title="Not recorded"]')
      expect(notRecorded?.textContent).toContain('—')

      card?.click()
      await flushPromises()
      expect(document.body.querySelector('.modal-title')?.textContent).toContain('Receipt #123456789')
    } finally {
      wrapper.unmount()
    }
  })

  it('paginates sales history via backend and resets to page 1 when filters change', async () => {
    const allSales = Array.from({ length: 12 }, (_, index) => ({
      ...sale,
      id: `sale-${index + 1}`,
      saleNumber: `SALE-${String(index + 1).padStart(3, '0')}`,
      items: [],
    }))
    salesApi.list.mockImplementation((query: { page?: number; pageSize?: number } = {}) => {
      const page = query.page ?? 1
      const pageSize = query.pageSize ?? 10
      return Promise.resolve({
        items: allSales.slice((page - 1) * pageSize, page * pageSize),
        total: allSales.length,
        page,
        pageSize,
      })
    })

    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.currentUser = {
      id: 'owner-a',
      businessId: 'business-a',
      name: 'Owner',
      email: 'owner@test.local',
      role: 'OWNER',
      active: true,
      business: { id: 'business-a', name: 'Test Shop', businessType: 'Retail' },
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/sales', component: SalesPage }],
    })
    await router.push('/sales')
    await router.isReady()
    const wrapper = mount(SalesPage, { global: { plugins: [pinia, router] } })

    try {
      await flushPromises()
      expect(wrapper.text()).toContain('Showing 1–10 of 12 sales')
      expect(wrapper.text()).toContain('Page 1 / 2')
      expect(wrapper.findAll('tbody tr')).toHaveLength(10)

      await wrapper.findAll('button').find((b) => b.text() === 'Next')?.trigger('click')
      await flushPromises()

      expect(salesApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 10 }))
      expect(wrapper.text()).toContain('Showing 11–12 of 12 sales')
      expect(wrapper.text()).toContain('Page 2 / 2')
      expect(wrapper.findAll('tbody tr')).toHaveLength(2)
      expect(wrapper.text()).toContain('#SALE-012')

      await wrapper.find('#sales-from').setValue('2026-12-01')
      await wrapper.find('form').trigger('submit.prevent')
      await flushPromises()

      expect(salesApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageSize: 10 }))
      expect(wrapper.text()).toContain('Showing 1–10 of 12 sales')
      expect(wrapper.text()).toContain('Page 1 / 2')
    } finally {
      wrapper.unmount()
    }
  })
})
