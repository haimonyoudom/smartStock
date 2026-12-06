<script setup lang="ts">
import { useI18n } from '@/i18n'
const { t } = useI18n()
defineProps<{ stock: number; threshold: number }>()
</script>

<template>
  <span v-if="stock <= threshold" class="badge bg-danger">{{ t('Low stock') }}</span>
  <span v-else class="badge bg-success">{{ t('In stock') }}</span>
</template>
