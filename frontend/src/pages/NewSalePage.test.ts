import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import NewSalePage from './NewSalePage.vue'
import { useAuthStore } from '@/stores/auth'

const productsApi = vi.hoisted(() => ({
  list: vi.fn(),
  adjustStock: vi.fn(),
}))
const stockMovementsApi = vi.hoisted(() => ({
  list: vi.fn(),
}))
const salesApi = vi.hoisted(() => ({
  create: vi.fn(),
}))

vi.mock('@/api/products', () => ({ productsApi }))
vi.mock('@/api/stockMovements', () => ({ stockMovementsApi }))
vi.mock('@/api/sales', () => ({ salesApi }))

const product = {
  id: 'product-a',
  name: 'Coffee',
  sku: 'COF-1',
  sellingPrice: 3.25,
  stockQuantity: 5,
  lowStockThreshold: 1,
  active: true,
}

describe('NewSalePage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    productsApi.list.mockResolvedValue({ items: [product], total: 1, page: 1, pageSize: 100 })
    stockMovementsApi.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 100 })
  })

  function mountPage() {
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
    return mount(NewSalePage, { global: { plugins: [pinia] } })
  }

  it('renders available products and updates the cart total', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('New Sale')
    expect(wrapper.text()).toContain('Coffee')
    expect(wrapper.text()).toContain('$3.25')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Your cart is empty.')
    expect(wrapper.find('strong.fs-3').text()).toBe('$0.00')

    await wrapper.findAll('button').find((button) => button.text().includes('Add'))?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Product ID: product-a')
    expect(wrapper.find('.cart-table tbody').text()).not.toContain('Your cart is empty.')
    expect(wrapper.find('strong.fs-3').text()).toBe('$3.25')

    await wrapper.find('.stepper-value').setValue('3')
    expect(wrapper.find<HTMLInputElement>('.stepper-value').element.value).toBe('3')
    expect(wrapper.find('strong.fs-3').text()).toBe('$9.75')
  })

  it('shows an API error and keeps the cart when checkout fails', async () => {
    salesApi.create.mockRejectedValue(new Error('Insufficient stock'))
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.findAll('button').find((button) => button.text().includes('Add'))?.trigger('click')
    await wrapper.find('#payment-method').setValue('CASH')
    await wrapper.findAll('button').find((button) => button.text().includes('Complete sale'))?.trigger('click')
    await flushPromises()

    expect(salesApi.create).toHaveBeenCalledWith({
      items: [{ productId: 'product-a', quantity: 1 }],
      paymentMethod: 'CASH',
    })
    expect(wrapper.text()).toContain('Could not save sale: Insufficient stock')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find('strong.fs-3').text()).toBe('$3.25')
  })

  it('submits a successful sale and clears the cart', async () => {
    salesApi.create.mockResolvedValue({
      id: 'sale-a',
      saleNumber: 'SALE-001',
      businessId: 'business-a',
      saleDate: '2026-12-13T00:00:00.000Z',
      totalAmount: 3.25,
      paymentMethod: 'CASH',
      createdById: 'owner-a',
      status: 'COMPLETED',
      items: [{
        id: 'item-a',
        saleId: 'sale-a',
        productId: 'product-a',
        quantity: 1,
        unitPrice: 3.25,
        subtotal: 3.25,
      }],
    })
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.findAll('button').find((button) => button.text().includes('Add'))?.trigger('click')
    await wrapper.find('#payment-method').setValue('CASH')
    await wrapper.findAll('button').find((button) => button.text().includes('Complete sale'))?.trigger('click')
    await flushPromises()

    expect(salesApi.create).toHaveBeenCalledWith({
      items: [{ productId: 'product-a', quantity: 1 }],
      paymentMethod: 'CASH',
    })
    expect(wrapper.text()).toContain('Sale recorded')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Your cart is empty.')
    expect(wrapper.find('strong.fs-3').text()).toBe('$0.00')
  })

  it('collapses long receipts with mobile and tablet limits and can expand them', async () => {
    salesApi.create.mockResolvedValue({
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
    })
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.findAll('button').find((button) => button.text().includes('Add'))?.trigger('click')
    await wrapper.find('#payment-method').setValue('CASH')
    await wrapper.findAll('button').find((button) => button.text().includes('Complete sale'))?.trigger('click')
    await flushPromises()

    const table = wrapper.find('.receipt-items-table')
    const rows = table.findAll('tbody tr')
    expect(rows).toHaveLength(12)
    expect(rows[4]?.classes()).not.toContain('receipt-item-mobile-overflow')
    expect(rows[5]?.classes()).toContain('receipt-item-mobile-overflow')
    expect(rows[9]?.classes()).not.toContain('receipt-item-tablet-overflow')
    expect(rows[10]?.classes()).toContain('receipt-item-tablet-overflow')
    expect(wrapper.find('.receipt-items-toggle-mobile').text()).toContain('Show all items (12)')
    expect(wrapper.find('.receipt-items-toggle-tablet').text()).toContain('Show all items (12)')

    await wrapper.find('.receipt-items-toggle-mobile').trigger('click')
    expect(table.classes()).toContain('receipt-items-expanded')
    expect(wrapper.find('.receipt-items-toggle-mobile').text()).toContain('Show fewer items')

    await wrapper.find('.receipt-items-toggle-mobile').trigger('click')
    expect(table.classes()).not.toContain('receipt-items-expanded')
  })

  it('prevents adding more than the available stock', async () => {
    productsApi.list.mockResolvedValue([{ ...product, stockQuantity: 1 }])
    const wrapper = mountPage()
    await flushPromises()

    const addButton = wrapper.findAll('button').find((button) => button.text().includes('Add'))
    await addButton?.trigger('click')
    await addButton?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.cart-table tbody tr').exists()).toBe(true)
    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find<HTMLInputElement>('.cart-table tbody .stepper-value').element.value).toBe('1')
    expect(wrapper.find('.cart-table tbody button[aria-label="Increase quantity"]').attributes('disabled'))
      .toBeDefined()
    expect(wrapper.text()).toContain('Not enough stock: Coffee (1 left)')
    expect(wrapper.find('strong.fs-3').text()).toBe('$3.25')
  })

  it('searches, paginates products, preserves cart across pages, and submits combined sale', async () => {
    const catalog = Array.from({ length: 12 }, (_, index) => ({
      id: `product-${index + 1}`,
      name: index === 0 ? 'Coffee' : index === 11 ? 'Matcha Latte' : `Item ${index + 1}`,
      sku: `SKU-${index + 1}`,
      sellingPrice: index === 0 ? 3.25 : 4.5,
      stockQuantity: 10,
      lowStockThreshold: 2,
      active: true,
    }))

    productsApi.list.mockImplementation((query: { page?: number; pageSize?: number; search?: string } = {}) => {
      const page = query.page ?? 1
      const pageSize = query.pageSize ?? 10
      const search = query.search?.trim().toLowerCase()
      const filtered = search
        ? catalog.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(search))
        : catalog
      return Promise.resolve({
        items: filtered.slice((page - 1) * pageSize, page * pageSize),
        total: filtered.length,
        page,
        pageSize,
      })
    })

    salesApi.create.mockResolvedValue({
      id: 'sale-multi',
      saleNumber: 'SALE-002',
      businessId: 'business-a',
      saleDate: '2026-12-13T00:00:00.000Z',
      totalAmount: 7.75,
      paymentMethod: 'CASH',
      createdById: 'owner-a',
      status: 'COMPLETED',
      items: [
        { id: 'i1', saleId: 'sale-multi', productId: 'product-1', quantity: 1, unitPrice: 3.25, subtotal: 3.25 },
        { id: 'i2', saleId: 'sale-multi', productId: 'product-12', quantity: 1, unitPrice: 4.5, subtotal: 4.5 },
      ],
    })

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('Showing 1–10 of 12 products')
    expect(wrapper.text()).toContain('Page 1 / 2')
    await wrapper.find('[data-testid="product-select-item"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find('strong.fs-3').text()).toBe('$3.25')

    await wrapper.findAll('button').find((b) => b.text() === 'Next')?.trigger('click')
    await flushPromises()

    expect(productsApi.list).toHaveBeenLastCalledWith({
      page: 2,
      pageSize: 10,
      active: true,
      search: undefined,
    })
    expect(wrapper.text()).toContain('Showing 11–12 of 12 products')
    expect(wrapper.text()).toContain('Page 2 / 2')
    expect(wrapper.text()).toContain('Matcha Latte')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find('strong.fs-3').text()).toBe('$3.25')

    const matchaAddBtn = wrapper
      .findAll('[data-testid="product-select-item"]')
      .find((el) => el.text().includes('Matcha Latte'))
      ?.find('button')
    await matchaAddBtn?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Matcha Latte')
    expect(wrapper.find('strong.fs-3').text()).toBe('$7.75')

    await wrapper.get('#new-sale-product-search').setValue('Matcha')
    await flushPromises()
    expect(productsApi.list).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 10,
      active: true,
      search: 'Matcha',
    })
    expect(wrapper.find('.cart-table tbody').text()).toContain('Coffee')
    expect(wrapper.find('.cart-table tbody').text()).toContain('Matcha Latte')

    await wrapper.find('#payment-method').setValue('CASH')
    await wrapper.findAll('button').find((b) => b.text().includes('Complete sale'))?.trigger('click')
    await flushPromises()

    expect(salesApi.create).toHaveBeenCalledWith({
      items: [
        { productId: 'product-1', quantity: 1 },
        { productId: 'product-12', quantity: 1 },
      ],
      paymentMethod: 'CASH',
    })
    expect(wrapper.text()).toContain('Sale recorded')
    expect(wrapper.find('strong.fs-3').text()).toBe('$0.00')
  })
})
