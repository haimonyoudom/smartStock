<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import { useI18n } from '@/i18n'

const auth = useAuthStore()
const { t } = useI18n()
const router = useRouter()
const form = reactive({ businessName: '', businessType: '', name: '', email: '', password: '', confirmPassword: '' })
const error = ref('')
const isSubmitting = ref(false)

async function submit() {
  error.value = ''
  if (!form.businessName || !form.businessType || !form.name || !form.email || !form.password) {
    error.value = t('Please complete all fields.')
    return
  }
  if (form.password !== form.confirmPassword) {
    error.value = t('Passwords do not match.')
    return
  }
  isSubmitting.value = true
  try {
    await auth.register({
      businessName: form.businessName,
      businessType: form.businessType,
      name: form.name,
      email: form.email,
      password: form.password,
    })
    await router.replace('/products')
  } catch (cause) {
    error.value = cause instanceof ApiError ? cause.message : t('Unable to create the account.')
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
        <h1 class="h3 mb-2">{{ t('Create your business') }}</h1>
        <p class="text-muted mb-4">{{ t('The first account will be the business owner.') }}</p>
        <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
        <form @submit.prevent="submit">
          <label class="form-label" for="business-name">{{ t('Business name') }}</label>
          <input id="business-name" v-model.trim="form.businessName" class="form-control mb-3" required />
          <label class="form-label" for="business-type">{{ t('Business type') }}</label>
          <input id="business-type" v-model.trim="form.businessType" class="form-control mb-3" :placeholder="t('Retail')" required />
          <label class="form-label" for="owner-name">{{ t('Owner name') }}</label>
          <input id="owner-name" v-model.trim="form.name" class="form-control mb-3" autocomplete="name" required />
          <label class="form-label" for="email">{{ t('Email') }}</label>
          <input id="email" v-model.trim="form.email" class="form-control mb-3" type="email" autocomplete="email" required />
          <label class="form-label" for="password">{{ t('Password') }}</label>
          <input id="password" v-model="form.password" class="form-control mb-3" type="password" autocomplete="new-password" minlength="8" required />
          <label class="form-label" for="confirm-password">{{ t('Confirm password') }}</label>
          <input id="confirm-password" v-model="form.confirmPassword" class="form-control mb-4" type="password" autocomplete="new-password" required />
          <button class="btn btn-primary w-100" type="submit" :disabled="isSubmitting">
            {{ isSubmitting ? t('Creating account…') : t('Create owner account') }}
          </button>
        </form>
        <p class="text-center mt-4 mb-0">{{ t('Already registered?') }} <RouterLink to="/login">{{ t('Sign in') }}</RouterLink></p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.auth-page { min-height: 100vh; display: grid; place-items: center; padding: 1rem; background: #f6f8fc; }
.auth-card { width: min(100%, 520px); }
</style>
