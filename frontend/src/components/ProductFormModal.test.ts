import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ProductFormModal from './ProductFormModal.vue'

const product = {
  id: 'product-a',
  name: 'Coffee',
  sku: 'COF-1',
  sellingPrice: 3.25,
  stockQuantity: 5,
  lowStockThreshold: 1,
  active: true,
}

describe('ProductFormModal', () => {
  it('generates an unused SKU for a new product and keeps it editable', async () => {
    const wrapper = mount(ProductFormModal, {
      props: {
        product: null,
        takenSkus: ['COF-001', 'COF-002'],
        pending: false,
        serverError: null,
      },
      global: { stubs: { Teleport: true } },
    })

    await wrapper.find('input[placeholder="Product name"]').setValue('Coffee')
    await wrapper.findAll('button').find((button) => button.text().includes('Generate SKU'))?.trigger('click')

    const skuInput = wrapper.find<HTMLInputElement>('input[placeholder="e.g. PRD-001"]')
    expect(skuInput.element.value).toBe('COF-003')

    await skuInput.setValue('MY-SKU')
    expect(skuInput.element.value).toBe('MY-SKU')
  })

  it('requires a reason when the stock quantity changes', async () => {
    const wrapper = mount(ProductFormModal, {
      props: {
        product,
        takenSkus: ['COF-1'],
        pending: false,
        serverError: null,
      },
      global: { stubs: { Teleport: true } },
    })

    await wrapper.findAll('input[type="number"]')[1]?.setValue('8')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('A reason of at least 2 characters is required when changing stock.')
    expect(wrapper.emitted('save')).toBeUndefined()

    await wrapper.find('textarea').setValue('Stock count correction')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('save')?.[0]?.[0]).toMatchObject({
      stockQuantity: 8,
      reason: 'Stock count correction',
    })
  })
})
