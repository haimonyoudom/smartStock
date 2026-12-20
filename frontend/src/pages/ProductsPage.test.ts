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
const routerPush = vi.hoisted(() => vi.fn())

vi.mock('@/api/products', () => ({ productsApi }))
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

function mockServerPagination(query: { page?: number; pageSize?: number; search?: string } = {}) {
  const page = query.page ?? 1
  const pageSize = query.pageSize ?? 10
  const search = query.search?.trim().toLowerCase()
  const filtered = search
    ? products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(search))
    : products
  return Promise.resolve({
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    page,
    pageSize,
  })
}

describe('ProductsPage server-side pagination', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    productsApi.list.mockImplementation(mockServerPagination)
  })

  it('paginates via backend, disables boundary buttons, and resets to page 1 on search', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(ProductsPage, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(productsApi.list).toHaveBeenCalledWith({ page: 1, pageSize: 10, search: undefined })
    expect(wrapper.findAll('.test-product-table span')).toHaveLength(10)
    expect(wrapper.text()).toContain('Showing 1–10 of 12 products')
    expect(wrapper.text()).toContain('Page 1 / 2')

    const prevButton = () => wrapper.findAll('button').find((b) => b.text() === 'Previous')
    const nextButton = () => wrapper.findAll('button').find((b) => b.text() === 'Next')
    expect(prevButton()?.attributes('disabled')).toBeDefined()
    expect(nextButton()?.attributes('disabled')).toBeUndefined()

    await nextButton()?.trigger('click')
    await flushPromises()

    expect(productsApi.list).toHaveBeenLastCalledWith({ page: 2, pageSize: 10, search: undefined })
    expect(wrapper.findAll('.test-product-table span')).toHaveLength(2)
    expect(wrapper.text()).toContain('Special Coffee')
    expect(wrapper.text()).toContain('Showing 11–12 of 12 products')
    expect(wrapper.text()).toContain('Page 2 / 2')
    expect(prevButton()?.attributes('disabled')).toBeUndefined()
    expect(nextButton()?.attributes('disabled')).toBeDefined()

    await wrapper.get('#products-search').setValue('coffee')
    await flushPromises()

    expect(productsApi.list).toHaveBeenLastCalledWith({ page: 1, pageSize: 10, search: 'coffee' })
    expect(wrapper.findAll('.test-product-table span')).toHaveLength(1)
    expect(wrapper.text()).toContain('Showing 1–1 of 1 products')
    expect(wrapper.text()).toContain('Page 1 / 1')
    expect(wrapper.text()).toContain('Special Coffee')
    wrapper.unmount()
  })

  it('displays error state and retries loading', async () => {
    productsApi.list.mockRejectedValueOnce(new Error('Network error'))
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(ProductsPage, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Network error')
    await wrapper.findAll('button').find((b) => b.text() === 'Try again')?.trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.test-product-table span')).toHaveLength(10)
    wrapper.unmount()
  })
})
