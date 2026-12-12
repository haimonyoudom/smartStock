<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import { useI18n } from '@/i18n'

const auth = useAuthStore()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const form = reactive({ email: '', password: '' })
const error = ref('')
const isSubmitting = ref(false)

async function submit() {
  error.value = ''
  if (!form.email || !form.password) {
    error.value = t('Email and password are required.')
    return
  }
  isSubmitting.value = true
  try {
    await auth.login(form.email, form.password)
    const destination = typeof route.query.redirect === 'string'
      ? route.query.redirect
      : auth.currentUser?.role === 'OWNER' ? '/dashboard' : '/new-sale'
    await router.replace(destination)
  } catch (cause) {
    error.value = cause instanceof ApiError ? cause.message : t('Unable to sign in.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-card card shadow-sm">
      <div class="card-body p-4 p-md-5">
        <div class="d-flex justify-content-end mb-3"><LanguageSwitch /></div>
        <h1 class="h3 mb-2">{{ t('Sign in to Vendra') }}</h1>
        <p class="text-muted mb-4">{{ t('Manage your inventory and sales.') }}</p>
        <div v-if="auth.notice" class="alert alert-warning" role="alert">{{ t(auth.notice) }}</div>
        <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
        <form @submit.prevent="submit">
          <label class="form-label" for="email">{{ t('Email') }}</label>
          <input id="email" v-model.trim="form.email" class="form-control mb-3" type="email" autocomplete="email" required />
          <label class="form-label" for="password">{{ t('Password') }}</label>
          <input id="password" v-model="form.password" class="form-control mb-4" type="password" autocomplete="current-password" required />
          <button class="btn btn-primary w-100" type="submit" :disabled="isSubmitting">
            {{ isSubmitting ? t('Signing in…') : t('Sign in') }}
          </button>
        </form>
        <p class="text-center mt-4 mb-0">{{ t('New business?') }} <RouterLink to="/register">{{ t('Create an owner account') }}</RouterLink></p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.auth-page { min-height: 100vh; display: grid; place-items: center; padding: 1rem; background: #f6f8fc; }
.auth-card { width: min(100%, 440px); }
</style>
