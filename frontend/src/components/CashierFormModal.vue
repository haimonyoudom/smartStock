<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()

const props = defineProps<{
  pending: boolean
  serverError: string | null
}>()
const emit = defineEmits<{
  save: [data: { name: string; email: string; password: string }]
  cancel: []
}>()

const form = reactive({ name: '', email: '', password: '' })
const submitted = ref(false)

function onSubmit() {
  submitted.value = true
  if (
    form.name.trim().length < 2 ||
    form.name.trim().length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ||
    form.password.length < 8 ||
    form.password.length > 100
  ) return

  emit('save', {
    name: form.name.trim(),
    email: form.email.trim(),
    password: form.password,
  })
}
</script>

<template>
  <Teleport to="body">
    <div class="modal d-block cashier-backdrop" role="dialog" aria-modal="true" @click.self="!pending && emit('cancel')">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" style="max-width: 440px; width: 92vw">
        <form class="modal-content shadow-lg border rounded-3" novalidate @submit.prevent="onSubmit">
          <div class="modal-header">
            <h2 class="modal-title fs-5 fw-bold">{{ t('Create cashier account') }}</h2>
            <button type="button" class="btn-close" :aria-label="t('Close')" :disabled="pending" @click="emit('cancel')" />
          </div>
          <div class="modal-body d-grid gap-3">
            <p class="text-muted small mb-0">{{ t('The account will be created as a cashier in your business.') }}</p>
            <div>
              <label for="cashier-name" class="form-label">{{ t('Name') }}</label>
              <input id="cashier-name" v-model="form.name" class="form-control" autocomplete="name" required maxlength="100" />
              <small v-if="submitted && (form.name.trim().length < 2 || form.name.trim().length > 100)" class="text-danger">
                {{ t('Enter a name between 2 and 100 characters.') }}
              </small>
            </div>
            <div>
              <label for="cashier-email" class="form-label">{{ t('Email') }}</label>
              <input id="cashier-email" v-model="form.email" class="form-control" type="email" autocomplete="email" required />
              <small v-if="submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())" class="text-danger">
                {{ t('Enter a valid email address.') }}
              </small>
            </div>
            <div>
              <label for="cashier-password" class="form-label">{{ t('Temporary password') }}</label>
              <input id="cashier-password" v-model="form.password" class="form-control" type="password" autocomplete="new-password" required minlength="8" maxlength="100" />
              <small v-if="submitted && (form.password.length < 8 || form.password.length > 100)" class="text-danger">
                {{ t('Password must be 8–100 characters.') }}
              </small>
            </div>
            <div v-if="props.serverError" class="alert alert-danger mb-0" role="alert">{{ props.serverError }}</div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" :disabled="pending" @click="emit('cancel')">{{ t('Cancel') }}</button>
            <button type="submit" class="btn btn-primary" :disabled="pending">
              {{ pending ? t('Creating...') : t('Create cashier') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.cashier-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1055;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 45%);
}
</style>
