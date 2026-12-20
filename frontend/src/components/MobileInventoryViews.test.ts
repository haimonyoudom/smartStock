import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DashboardPage from '@/pages/DashboardPage.vue'
import LowStockTable from './LowStockTable.vue'
import ProductTable from './ProductTable.vue'
import { setLocale } from '@/i18n'

const productsApiMock = vi.hoisted(() => ({ list: vi.fn() }))
const salesApiMock = vi.hoisted(() => ({ list: vi.fn() }))
const usersApiMock = vi.hoisted(() => ({ list: vi.fn() }))

vi.mock('@/api/products', () => ({ productsApi: productsApiMock }))
vi.mock('@/api/sales', () => ({ salesApi: salesApiMock }))
vi.mock('@/api/users', () => ({ usersApi: usersApiMock }))
vi.mock('@/components/RevenueTrendChart.vue', () => ({
  default: { template: '<div />' },
}))

const product = {
  id: 'product-a',
  name: 'Jasmine Rice',
  sku: 'RICE-5KG',
  sellingPrice: 12.5,
  stockQuantity: 3,
  lowStockThreshold: 10,
  active: true,
}

describe('mobile inventory views', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setLocale('en')
  })

  it('renders product cards with existing owner actions', async () => {
    const wrapper = mount(ProductTable, {
      props: { products: [product], canManage: true },
    })

    expect(wrapper.find('.table-responsive').classes()).toContain('d-none')
    const card = wrapper.get('.mobile-product-list article')
    expect(card.text()).toContain('Jasmine Rice')
    expect(card.text()).toContain('SKU: RICE-5KG')
    expect(card.text()).toContain('$12.50')
    expect(card.text()).toContain('Low stock')

    const adjustButton = card.findAll('button').find((button) => button.text().trim() === 'Adjust')
    await adjustButton?.trigger('click')
    expect(wrapper.emitted('adjust')).toEqual([[product]])
  })

  it('renders alert cards with stock details and adjustment action', async () => {
    const wrapper = mount(LowStockTable, {
      props: { products: [product] },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    expect(wrapper.find('.table-responsive').classes()).toContain('d-none')
    const card = wrapper.get('.mobile-low-stock-list article')
    expect(card.text()).toContain('Jasmine Rice')
    expect(card.text()).toContain('Current stock: 3')
    expect(card.text()).toContain('Threshold: 10')

    await card.get('button').trigger('click')
    expect(wrapper.emitted('adjust')).toEqual([[product]])
  })

  it('renders compact dashboard cards alongside desktop tables', async () => {
    productsApiMock.list.mockResolvedValue({ items: [product], total: 1, page: 1, pageSize: 100 })
    salesApiMock.list.mockResolvedValue({ items: [{
      id: 'sale-a',
      saleNumber: 'SALE-001234',
      businessId: 'business-a',
      saleDate: '2026-12-16T00:00:00.000Z',
      totalAmount: 12.5,
      paymentMethod: 'CASH',
      createdById: 'cashier-a',
      status: 'COMPLETED',
      items: [],
    }], total: 1, page: 1, pageSize: 100 })
    usersApiMock.list.mockResolvedValue({ items: [{
      id: 'cashier-a',
      name: 'Sokha Lim',
      email: 'cashier@example.test',
      role: 'CASHIER',
      active: true,
    }], total: 1, page: 1, pageSize: 100 })

    const wrapper = mount(DashboardPage, {
      global: {
        stubs: { RouterLink: RouterLinkStub },
      },
    })
    await flushPromises()

    expect(wrapper.findAll('.table-responsive')).toHaveLength(2)
    expect(wrapper.findAll('.table-responsive').every((table) => table.classes().includes('d-none'))).toBe(true)
    expect(wrapper.get('.dashboard-mobile-low-stock').text()).toContain('Jasmine Rice')
    expect(wrapper.get('.dashboard-mobile-low-stock').text()).toContain('RICE-5KG')
    expect(wrapper.get('.dashboard-mobile-sales').text()).toContain('$12.50')
    expect(wrapper.get('.dashboard-mobile-sales').text()).toContain('#SALE-001')
    expect(wrapper.get('.dashboard-mobile-sales').text()).toContain('Sokha Lim')
    expect(productsApiMock.list).toHaveBeenCalledWith({ page: 1, pageSize: 100 })
    expect(salesApiMock.list).toHaveBeenCalledWith({ page: 1, pageSize: 100 })
    expect(usersApiMock.list).toHaveBeenCalledWith({ page: 1, pageSize: 100 })

    wrapper.unmount()
  })
})
