import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AlertsPage from './AlertsPage.vue'
import { setLocale } from '@/i18n'

const productsApi = vi.hoisted(() => ({
  listLowStock: vi.fn(),
  adjustStock: vi.fn(),
}))

vi.mock('@/api/products', () => ({ productsApi }))

const lowStockItems = Array.from({ length: 12 }, (_, index) => ({
  id: `low-${index + 1}`,
  name: index === 11 ? 'Last Low Stock Item' : `Low Item ${index + 1}`,
  sku: `LOW-${index + 1}`,
  sellingPrice: 5,
  stockQuantity: index === 0 ? 0 : 2,
  lowStockThreshold: 5,
  active: true,
}))

describe('AlertsPage server-side pagination', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    setLocale('en')
    productsApi.listLowStock.mockImplementation((query: { page?: number; pageSize?: number } = {}) => {
      const page = query.page ?? 1
      const pageSize = query.pageSize ?? 10
      return Promise.resolve({
        items: lowStockItems.slice((page - 1) * pageSize, page * pageSize),
        total: lowStockItems.length,
        page,
        pageSize,
      })
    })
  })

  it('paginates low-stock alerts via backend', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(AlertsPage, {
      global: {
        plugins: [pinia],
        stubs: { RouterLink: RouterLinkStub },
      },
    })
    await flushPromises()

    expect(productsApi.listLowStock).toHaveBeenCalledWith({ page: 1, pageSize: 10 })
    expect(wrapper.text()).toContain('Showing 1–10 of 12 products')
    expect(wrapper.text()).toContain('Page 1 / 2')

    await wrapper.findAll('button').find((b) => b.text().trim() === 'Next')?.trigger('click')
    await flushPromises()

    expect(productsApi.listLowStock).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 })
    expect(wrapper.text()).toContain('Showing 11–12 of 12 products')
    expect(wrapper.text()).toContain('Last Low Stock Item')
    wrapper.unmount()
  })
})
