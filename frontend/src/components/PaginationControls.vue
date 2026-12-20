<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/i18n'

const props = withDefaults(
  defineProps<{
    page: number
    pageSize: number
    total: number
    loading?: boolean
    ariaLabel?: string
    itemLabel?: string
  }>(),
  {
    loading: false,
    ariaLabel: 'Pagination',
    itemLabel: 'records',
  },
)

const emit = defineEmits<{
  'update:page': [page: number]
}>()

const { t } = useI18n()

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const isFirstPage = computed(() => props.page <= 1)
const isLastPage = computed(() => props.page >= pageCount.value)
const startItem = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1))
const endItem = computed(() => Math.min(props.total, props.page * props.pageSize))

const pageItems = computed<Array<number | 'ellipsis'>>(() => {
  const totalPages = pageCount.value
  const current = Math.min(Math.max(1, props.page), totalPages)
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const items: Array<number | 'ellipsis'> = [1]
  let windowStart = Math.max(2, current - 1)
  let windowEnd = Math.min(totalPages - 1, current + 1)

  if (current <= 3) {
    windowStart = 2
    windowEnd = Math.min(totalPages - 1, 3)
  } else if (current >= totalPages - 2) {
    windowStart = Math.max(2, totalPages - 2)
    windowEnd = totalPages - 1
  }

  if (windowStart > 2) {
    items.push('ellipsis')
  }
  for (let p = windowStart; p <= windowEnd; p += 1) {
    items.push(p)
  }
  if (windowEnd < totalPages - 1) {
    items.push('ellipsis')
  }
  items.push(totalPages)
  return items
})

function goToPage(target: number) {
  if (props.loading || target < 1 || target > pageCount.value || target === props.page) return
  emit('update:page', target)
}
</script>

<template>
  <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
    <div class="small text-muted">
      <span>{{ t('Showing') }} {{ startItem }}–{{ endItem }} {{ t('of') }} {{ total }} {{ t(itemLabel) }}</span>
      <span class="mx-1">·</span>
      <span>{{ t('Page') }} {{ page }} / {{ pageCount }}</span>
      <span class="mx-1">·</span>
      <span>{{ pageSize }} {{ t('per page') }}</span>
    </div>
    <nav :aria-label="t(ariaLabel)">
      <div class="btn-group btn-group-sm flex-wrap" role="group" :aria-label="t(ariaLabel)">
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="loading || isFirstPage"
          @click="goToPage(page - 1)"
        >
          {{ t('Previous') }}
        </button>
        <template v-for="(item, index) in pageItems" :key="item === 'ellipsis' ? `ellipsis-${index}` : item">
          <span
            v-if="item === 'ellipsis'"
            class="btn btn-outline-secondary disabled"
            aria-hidden="true"
          >
            ...
          </span>
          <button
            v-else
            class="btn"
            :class="item === page ? 'btn-primary' : 'btn-outline-secondary'"
            type="button"
            :disabled="loading"
            :aria-current="item === page ? 'page' : undefined"
            @click="goToPage(item)"
          >
            {{ item }}
          </button>
        </template>
        <button
          class="btn btn-outline-secondary"
          type="button"
          :disabled="loading || isLastPage"
          @click="goToPage(page + 1)"
        >
          {{ t('Next') }}
        </button>
      </div>
    </nav>
  </div>
</template>
