<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { validateProduct, type ProductForm } from '@/validation'
import type { Product } from '@/types'
import { useI18n } from '@/i18n'

type ProductFormSubmission = ProductForm & { reason: string }

const { t } = useI18n()
const props = defineProps<{
  product: Product | null // null means add
  takenSkus: string[]
  pending: boolean
  serverError: string | null
}>()
const emit = defineEmits<{
  save: [data: ProductFormSubmission]
  cancel: []
}>()

const form = reactive<ProductForm>({
  name: props.product?.name ?? '',
  sku: props.product?.sku ?? '',
  sellingPrice: props.product?.sellingPrice ?? 0,
  stockQuantity: props.product?.stockQuantity ?? 0,
  lowStockThreshold: props.product?.lowStockThreshold ?? 5,
  active: props.product?.active ?? true,
})

const submitted = ref(false)
const stockReason = ref('')
const stockChanged = computed(() => props.product !== null && form.stockQuantity !== props.product.stockQuantity)

// when editing, the product's own SKU is not a duplicate
const others = computed(() => props.takenSkus.filter((s) => s !== props.product?.sku.toUpperCase()))
const errors = computed(() => validateProduct(form, others.value))
const stockReasonError = computed(() => stockChanged.value && stockReason.value.trim().length < 2)

function onSubmit() {
  submitted.value = true
  if (Object.keys(errors.value).length > 0 || stockReasonError.value) return
  emit('save', {
    ...form,
    name: form.name.trim(),
    sku: form.sku.trim(),
    reason: stockReason.value.trim(),
  })
}

function generateSku() {
  const prefix = form.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'PRD'
  const usedSkus = new Set(props.takenSkus.map((sku) => sku.toUpperCase()))
  let sequence = 1
  let sku = `${prefix}-${String(sequence).padStart(3, '0')}`
  while (usedSkus.has(sku)) {
    sequence += 1
    sku = `${prefix}-${String(sequence).padStart(3, '0')}`
  }
  form.sku = sku
}
</script>

<template>
  <Teleport to="body">
    <!-- Backdrop & Modal Container -->
    <div
      class="modal d-block pf-backdrop"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      @click.self="emit('cancel')"
    >
      <!-- Modal Dialog -->
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" style="max-width: 440px; width: 92vw">
        <form
          class="modal-content bg-white shadow-lg border rounded-3 overflow-hidden"
          novalidate
          @submit.prevent="onSubmit"
        >
          <div class="modal-header bg-white border-bottom px-4 py-3">
            <h5 class="modal-title fw-bold text-dark mb-0">{{ t(product ? 'Edit product' : 'Add product') }}</h5>
            <button type="button" class="btn-close" @click="emit('cancel')" :aria-label="t('Close')"></button>
          </div>

          <div class="modal-body bg-white d-grid gap-3 p-4">
            <!-- Name -->
            <div>
              <label class="form-label small fw-semibold text-dark">{{ t('Name') }}</label>
              <input v-model="form.name" class="form-control" :placeholder="t('Product name')" />
              <p v-if="submitted && errors.name" class="text-danger small mb-0 mt-1">{{ t(errors.name) }}</p>
            </div>

            <!-- SKU -->
            <div>
              <div class="d-flex justify-content-between align-items-center gap-2">
                <label class="form-label small fw-semibold text-dark mb-1">{{ t('SKU') }}</label>
                <button
                  v-if="!product"
                  type="button"
                  class="btn btn-sm btn-outline-secondary mb-1"
                  :disabled="pending"
                  @click="generateSku"
                >
                  {{ t('Generate SKU') }}
                </button>
              </div>
              <input v-model="form.sku" class="form-control" :placeholder="t('e.g. PRD-001')" />
              <p v-if="submitted && errors.sku" class="text-danger small mb-0 mt-1">{{ t(errors.sku) }}</p>
            </div>

            <!-- Selling price -->
            <div>
              <label class="form-label small fw-semibold text-dark">{{ t('Selling price ($)') }}</label>
              <input v-model.number="form.sellingPrice" class="form-control" type="number" step="0.01" />
              <p v-if="submitted && errors.sellingPrice" class="text-danger small mb-0 mt-1">
                {{ t(errors.sellingPrice) }}
              </p>
            </div>

            <!-- Stock quantity -->
            <div>
              <label class="form-label small fw-semibold text-dark">{{ t('Stock quantity') }}</label>
              <input v-model.number="form.stockQuantity" class="form-control" type="number" />
              <p v-if="submitted && errors.stockQuantity" class="text-danger small mb-0 mt-1">
                {{ t(errors.stockQuantity) }}
              </p>
            </div>

            <div v-if="stockChanged">
              <label class="form-label small fw-semibold text-dark">{{ t('Reason') }}</label>
              <textarea
                v-model="stockReason"
                class="form-control"
                :placeholder="t('Why is the stock quantity changing?')"
                maxlength="100"
                rows="2"
                required
              />
              <p v-if="submitted && stockReasonError" class="text-danger small mb-0 mt-1">
                {{ t('A reason of at least 2 characters is required when changing stock.') }}
              </p>
            </div>

            <!-- Low-stock threshold -->
            <div>
              <label class="form-label small fw-semibold text-dark">{{ t('Low-stock threshold') }}</label>
              <input v-model.number="form.lowStockThreshold" class="form-control" type="number" />
              <p v-if="submitted && errors.lowStockThreshold" class="text-danger small mb-0 mt-1">
                {{ t(errors.lowStockThreshold) }}
              </p>
            </div>

            <!-- Active checkbox -->
            <div class="form-check">
              <input v-model="form.active" class="form-check-input" type="checkbox" id="pf-active" />
              <label class="form-check-label small text-dark" for="pf-active">{{ t('Active') }}</label>
            </div>

            <!-- Server error -->
            <div v-if="serverError" class="alert alert-danger py-2 px-3 small mb-0">{{ serverError }}</div>
          </div>

          <div class="modal-footer bg-white border-top px-4 py-3">
            <button type="button" class="btn btn-outline-secondary" @click="emit('cancel')">{{ t('Cancel') }}</button>
            <button type="submit" class="btn btn-primary" :disabled="pending">
              {{ pending ? t('Saving...') : t('Save') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.pf-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1055;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
}
.modal-content {
  background-color: #ffffff !important;
}
</style>
