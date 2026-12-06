<script setup lang="ts">
import { useI18n } from '@/i18n'

withDefaults(defineProps<{ inverted?: boolean }>(), { inverted: false })
const { t } = useI18n()
</script>

<template>
  <img
    src="/logo.webp"
    :alt="t('Vendra logo')"
    class="brand-logo"
    :class="{ 'brand-logo-inverted': inverted }"
  />
</template>

<style scoped>
.brand-logo {
  display: block;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 10px;
  object-fit: cover;
  object-position: center;
}

.brand-logo-inverted {
  border: 1px solid rgb(255 255 255 / 22%);
}
</style>
