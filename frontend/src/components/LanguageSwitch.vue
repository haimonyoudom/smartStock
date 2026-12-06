<script setup lang="ts">
import { useI18n } from '@/i18n'

const { locale, setLocale, t } = useI18n()
</script>

<template>
  <div class="language-switch btn-group" role="group" :aria-label="t('Switch language')">
    <button
      type="button"
      class="btn btn-sm"
      :class="locale === 'en' ? 'btn-primary' : 'btn-outline-secondary'"
      :aria-pressed="locale === 'en'"
      @click="setLocale('en')"
    >
      EN
    </button>
    <button
      type="button"
      class="btn btn-sm"
      :class="locale === 'kh' ? 'btn-primary' : 'btn-outline-secondary'"
      :aria-pressed="locale === 'kh'"
      @click="setLocale('kh')"
    >
      KH
    </button>
  </div>
</template>

<style scoped>
.language-switch .btn {
  min-width: 42px;
  font-size: 0.75rem;
  font-weight: 700;
}
</style>
