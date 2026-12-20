import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PaginationControls from './PaginationControls.vue'

describe('PaginationControls', () => {
  it('displays range, page, page size, total, and numbered pages with ellipsis', async () => {
    const wrapper = mount(PaginationControls, {
      props: {
        page: 1,
        pageSize: 10,
        total: 100,
        itemLabel: 'products',
      },
    })

    expect(wrapper.text()).toContain('Showing 1–10 of 100 products')
    expect(wrapper.text()).toContain('Page 1 / 10')
    expect(wrapper.text()).toContain('10 per page')

    const labels = wrapper.findAll('button, span.disabled').map((el) => el.text().trim())
    expect(labels).toEqual(['Previous', '1', '2', '3', '...', '10', 'Next'])

    const prevBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Previous')
    const nextBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Next')
    expect(prevBtn?.attributes('disabled')).toBeDefined()
    expect(nextBtn?.attributes('disabled')).toBeUndefined()

    const page3Btn = wrapper.findAll('button').find((b) => b.text().trim() === '3')
    await page3Btn?.trigger('click')
    expect(wrapper.emitted('update:page')).toEqual([[3]])
  })

  it('disables Next on the last page', () => {
    const wrapper = mount(PaginationControls, {
      props: {
        page: 10,
        pageSize: 10,
        total: 95,
        itemLabel: 'products',
      },
    })

    expect(wrapper.text()).toContain('Showing 91–95 of 95 products')
    const nextBtn = wrapper.findAll('button').find((b) => b.text().trim() === 'Next')
    expect(nextBtn?.attributes('disabled')).toBeDefined()
  })
})
