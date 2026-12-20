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

function mockServerUsers(query: { page?: number; pageSize?: number; search?: string } = {}) {
  const page = query.page ?? 1
  const pageSize = query.pageSize ?? 10
  const search = query.search?.trim().toLowerCase()
  const filtered = search
    ? users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search))
    : users
  return Promise.resolve({
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    page,
    pageSize,
  })
}

describe('AdminPage server-side pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usersApi.list.mockImplementation(mockServerUsers)
  })

  it('renders cashier rows across server pages and resets to page 1 on search', async () => {
    const wrapper = mount(AdminPage)
    await flushPromises()

    expect(usersApi.list).toHaveBeenCalledWith({ page: 1, pageSize: 10, search: undefined })
    expect(wrapper.findAll('tbody tr')).toHaveLength(10)
    expect(wrapper.text()).toContain('Showing 1–10 of 12 users')
    expect(wrapper.text()).toContain('Page 1 / 2')

    const prevButton = () => wrapper.findAll('button').find((b) => b.text() === 'Previous')
    const nextButton = () => wrapper.findAll('button').find((b) => b.text() === 'Next')
    expect(prevButton()?.attributes('disabled')).toBeDefined()
    expect(nextButton()?.attributes('disabled')).toBeUndefined()

    await nextButton()?.trigger('click')
    await flushPromises()

    expect(usersApi.list).toHaveBeenLastCalledWith({ page: 2, pageSize: 10, search: undefined })
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(wrapper.text()).toContain('Sokha Cashier')
    expect(wrapper.text()).toContain('Showing 11–12 of 12 users')
    expect(wrapper.text()).toContain('Page 2 / 2')
    expect(prevButton()?.attributes('disabled')).toBeUndefined()
    expect(nextButton()?.attributes('disabled')).toBeDefined()

    await wrapper.get('#users-search').setValue('sokha')
    await flushPromises()

    expect(usersApi.list).toHaveBeenLastCalledWith({ page: 1, pageSize: 10, search: 'sokha' })
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.text()).toContain('Showing 1–1 of 1 users')
    expect(wrapper.text()).toContain('Page 1 / 1')
    wrapper.unmount()
  })
})
