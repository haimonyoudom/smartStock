import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProductsPage from './ProductsPage.vue'

const productsApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  adjustStock: vi.fn(),
}))
const stockMovementsApi = vi.hoisted(() => ({ list: vi.fn() }))
const routerPush = vi.hoisted(() => vi.fn())

vi.mock('@/api/products', () => ({ productsApi }))
vi.mock('@/api/stockMovements', () => ({ stockMovementsApi }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: routerPush }),
}))
vi.mock('@/components/ProductTable.vue', () => ({
  default: {
    props: ['products'],
    template: '<div class="test-product-table"><span v-for="item in products" :key="item.id">{{ item.name }}</span></div>',
  },
}))

const products = Array.from({ length: 12 }, (_, index) => ({
  id: `product-${index + 1}`,
  name: index === 11 ? 'Special Coffee' : `Product ${index + 1}`,
  sku: `SKU-${index + 1}`,
  sellingPrice: 1,
  stockQuantity: 5,
  lowStockThreshold: 1,
  active: true,
}))

describe('ProductsPage paginated data', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    productsApi.list.mockResolvedValue({ items: products, total: 12, page: 1, pageSize: 100 })
    stockMovementsApi.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 100 })
  })

  it('searches and paginates the complete collection from a paginated API response', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(ProductsPage, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('.test-product-table span')).toHaveLength(10)
    expect(wrapper.text()).toContain('Page 1 / 2')
    await wrapper.findAll('button').find((button) => button.text() === 'Next')?.trigger('click')
    expect(wrapper.findAll('.test-product-table span')).toHaveLength(2)
    expect(wrapper.text()).toContain('Special Coffee')

    await wrapper.get('#products-search').setValue('coffee')
    expect(wrapper.findAll('.test-product-table span')).toHaveLength(1)
    expect(wrapper.text()).toContain('Page 1 / 1')
    expect(wrapper.text()).toContain('Special Coffee')
    wrapper.unmount()
  })
})
