<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useI18n } from '@/i18n'
const route = useRoute()
const { t } = useI18n()
</script>

<template>
  <section>
    <h1>{{ t(String(route.meta.title ?? '')) }}</h1>
    <p>{{ t('Coming soon.') }}</p>
  </section>
</template>