import { describe, expect, it, vi } from 'vitest'
import { fetchAllPages } from './pagination'

describe('fetchAllPages', () => {
  it('collects every page using the server pagination metadata', async () => {
    const loadPage = vi.fn()
      .mockResolvedValueOnce({ items: ['a', 'b'], total: 3, page: 1, pageSize: 2 })
      .mockResolvedValueOnce({ items: ['c'], total: 3, page: 2, pageSize: 2 })

    await expect(fetchAllPages(loadPage)).resolves.toEqual(['a', 'b', 'c'])
    expect(loadPage).toHaveBeenNthCalledWith(1, { page: 1, pageSize: 100 })
    expect(loadPage).toHaveBeenNthCalledWith(2, { page: 2, pageSize: 100 })
  })

  it('keeps compatibility with legacy plain-array responses', async () => {
    const loadPage = vi.fn().mockResolvedValue(['a', 'b'])
    await expect(fetchAllPages(loadPage)).resolves.toEqual(['a', 'b'])
    expect(loadPage).toHaveBeenCalledTimes(1)
  })

  it('rejects malformed paginated responses instead of rendering an empty result', async () => {
    const loadPage = vi.fn().mockResolvedValue({ items: 'not-an-array', total: 1, page: 1, pageSize: 10 })
    await expect(fetchAllPages(loadPage)).rejects.toThrow('invalid paginated response')
  })

  it('surfaces a missing page when metadata says more records exist', async () => {
    const loadPage = vi.fn()
      .mockResolvedValueOnce({ items: ['a'], total: 2, page: 1, pageSize: 1 })
      .mockResolvedValueOnce({ items: [], total: 2, page: 2, pageSize: 1 })
    await expect(fetchAllPages(loadPage)).rejects.toThrow('incomplete paginated response')
  })
})
