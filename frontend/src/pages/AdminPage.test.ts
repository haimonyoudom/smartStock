import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AdminPage from './AdminPage.vue'

const usersApi = vi.hoisted(() => ({
  list: vi.fn(),
  createCashier: vi.fn(),
  setActive: vi.fn(),
}))

vi.mock('@/api/users', () => ({ usersApi }))
vi.mock('@/components/CashierFormModal.vue', () => ({
  default: { template: '<div />' },
}))

const users = Array.from({ length: 12 }, (_, index) => ({
  id: `user-${index + 1}`,
  name: index === 11 ? 'Sokha Cashier' : `User ${index + 1}`,
  email: `user${index + 1}@example.test`,
  role: 'CASHIER',
  active: true,
}))

describe('AdminPage paginated data', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usersApi.list.mockResolvedValue({ items: users, total: 12, page: 1, pageSize: 100 })
  })

  it('renders cashier rows across pages and supports search', async () => {
    const wrapper = mount(AdminPage)
    await flushPromises()

    expect(wrapper.findAll('tbody tr')).toHaveLength(10)
    expect(wrapper.text()).toContain('Page 1 / 2')
    await wrapper.findAll('button').find((button) => button.text() === 'Next')?.trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(wrapper.text()).toContain('Sokha Cashier')

    await wrapper.get('#users-search').setValue('sokha')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('Page 1 / 1')
    wrapper.unmount()
  })
})
