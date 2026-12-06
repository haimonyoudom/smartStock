<script setup lang="ts">
import { useI18n } from '@/i18n'
const { t } = useI18n()
</script>

<template>
  <section class="page">
    <h1>{{ t('Page not found') }}</h1>
    <p>{{ t('This page does not exist.') }}</p>
    <RouterLink to="/products">{{ t('Back to products') }}</RouterLink>
  </section>
</template>