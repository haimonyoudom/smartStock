export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface PaginationQuery {
  page?: number
  pageSize?: number
}

function isPaginatedResponse<T>(value: unknown): value is PaginatedResponse<T> {
  if (typeof value !== 'object' || value === null) return false
  const response = value as Partial<PaginatedResponse<T>>
  return Array.isArray(response.items)
    && Number.isInteger(response.total)
    && Number.isInteger(response.page)
    && Number.isInteger(response.pageSize)
    && (response.total ?? -1) >= 0
    && (response.page ?? 0) >= 1
    && (response.pageSize ?? 0) >= 1
}

export function normalizePaginatedResponse<T>(
  value: PaginatedResponse<T> | T[],
  fallbackPage = 1,
  fallbackPageSize = 10,
): PaginatedResponse<T> {
  if (Array.isArray(value)) {
    return {
      items: value,
      total: value.length,
      page: fallbackPage,
      pageSize: fallbackPageSize,
    }
  }
  if (!isPaginatedResponse<T>(value)) {
    throw new Error('The server returned an invalid paginated response.')
  }
  return value
}

export async function fetchAllPages<T>(
  loadPage: (query: Required<PaginationQuery>) => Promise<PaginatedResponse<T> | T[]>,
  pageSize = 100,
): Promise<T[]> {
  const first = await loadPage({ page: 1, pageSize })
  if (Array.isArray(first)) return first
  if (!isPaginatedResponse<T>(first) || (first.total > 0 && first.items.length === 0)) {
    throw new Error('The server returned an invalid paginated response.')
  }

  const items = [...first.items]
  let page = first.page
  while (items.length < first.total) {
    page += 1
    const response = await loadPage({ page, pageSize })
    if (Array.isArray(response)) {
      throw new Error('The server changed response format while loading paginated data.')
    }
    if (!isPaginatedResponse<T>(response) || response.page !== page || response.items.length === 0) {
      throw new Error('The server returned an incomplete paginated response.')
    }
    items.push(...response.items)
  }
  return items
}
