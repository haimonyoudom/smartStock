import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProductDetailPage from './ProductDetailPage.vue'
import { setLocale } from '@/i18n'

const productsApi = vi.hoisted(() => ({ get: vi.fn() }))
const stockMovementsApi = vi.hoisted(() => ({ listByProduct: vi.fn() }))

vi.mock('@/api/products', () => ({ productsApi }))
vi.mock('@/api/stockMovements', () => ({ stockMovementsApi }))

const product = {
  id: 'product-a',
  name: 'Coffee',
  sku: 'COF-1',
  sellingPrice: 3.25,
  stockQuantity: 15,
  lowStockThreshold: 5,
  active: true,
}

const movements = Array.from({ length: 12 }, (_, index) => ({
  id: `move-${index + 1}`,
  businessId: 'business-a',
  productId: 'product-a',
  userId: 'owner-a',
  movementType: 'ADJUSTMENT',
  quantityChange: index + 1,
  reason: `Reason ${index + 1}`,
  createdAt: `2026-12-${String(12 - index).padStart(2, '0')}T10:00:00.000Z`,
}))

describe('ProductDetailPage server-side pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setLocale('en')
    productsApi.get.mockResolvedValue(product)
    stockMovementsApi.listByProduct.mockImplementation((_id: string, query: { page?: number; pageSize?: number }) => {
      const page = query.page ?? 1
      const pageSize = query.pageSize ?? 10
      return Promise.resolve({
        items: movements.slice((page - 1) * pageSize, page * pageSize),
        total: movements.length,
        page,
        pageSize,
      })
    })
  })

  it('loads product and paginates stock movements via backend', async () => {
    const wrapper = mount(ProductDetailPage, {
      props: { id: 'product-a' },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    await flushPromises()

    expect(productsApi.get).toHaveBeenCalledWith('product-a')
    expect(stockMovementsApi.listByProduct).toHaveBeenCalledWith('product-a', {
      page: 1,
      pageSize: 10,
      sortOrder: 'desc',
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(10)
    expect(wrapper.text()).toContain('Showing 1–10 of 12 records')
    expect(wrapper.text()).toContain('Page 1 / 2')

    const prevButton = () => wrapper.findAll('button').find((b) => b.text() === 'Previous')
    const nextButton = () => wrapper.findAll('button').find((b) => b.text() === 'Next')
    expect(prevButton()?.attributes('disabled')).toBeDefined()
    expect(nextButton()?.attributes('disabled')).toBeUndefined()

    await nextButton()?.trigger('click')
    await flushPromises()

    expect(stockMovementsApi.listByProduct).toHaveBeenLastCalledWith('product-a', {
      page: 2,
      pageSize: 10,
      sortOrder: 'desc',
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(wrapper.text()).toContain('Reason 12')
    expect(wrapper.text()).toContain('Showing 11–12 of 12 records')
    expect(wrapper.text()).toContain('Page 2 / 2')
    expect(prevButton()?.attributes('disabled')).toBeUndefined()
    expect(nextButton()?.attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })
})
