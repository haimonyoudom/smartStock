<script setup lang="ts">
import { useI18n } from '@/i18n'

const props = withDefaults(defineProps<{ modelValue: number; min?: number; max?: number }>(), {
  min: 1,
  max: Infinity,
})
const emit = defineEmits<{ 'update:modelValue': [value: number] }>()
const { t } = useI18n()

function updateQuantity(event: Event) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return

  const quantity = input.valueAsNumber
  if (Number.isInteger(quantity) && quantity >= props.min && quantity <= props.max) {
    emit('update:modelValue', quantity)
  } else {
    input.value = String(props.modelValue)
  }
}
</script>

<template>
  <div class="stepper-wrap">
    <button
      type="button"
      class="stepper-btn"
      :disabled="modelValue <= min"
      :aria-label="t('Decrease quantity')"
      @click="emit('update:modelValue', modelValue - 1)"
    >-</button>
    <input
      class="stepper-value"
      type="number"
      :value="modelValue"
      :min="min"
      :max="max"
      step="1"
      :aria-label="t('Quantity')"
      @change="updateQuantity"
    />
    <button
      type="button"
      class="stepper-btn"
      :disabled="modelValue >= max"
      :aria-label="t('Increase quantity')"
      @click="emit('update:modelValue', modelValue + 1)"
    >+</button>
  </div>
</template>

<style scoped>
.stepper-wrap {
  display: inline-flex;
  align-items: center;
  border: 1px solid #ced4da;
  border-radius: 6px;
  background: #fff;
  overflow: hidden;
  max-width: 82px;
}

.stepper-btn {
  width: 25px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: #f8fafc;
  color: #334155;
  font-weight: bold;
  font-size: 14px;
  cursor: pointer;
  padding: 0;
  transition: background 0.15s ease;
}

.stepper-btn:hover:not(:disabled) {
  background: #e2e8f0;
}

.stepper-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.stepper-value {
  width: 42px;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #1e293b;
  appearance: textfield;
}

.stepper-value::-webkit-inner-spin-button,
.stepper-value::-webkit-outer-spin-button {
  margin: 0;
  appearance: none;
}

@media (min-width: 576px) {
  .stepper-wrap {
    max-width: 110px;
  }
  .stepper-btn {
    width: 30px;
    height: 30px;
    font-size: 15px;
  }
  .stepper-value {
    width: 50px;
    font-size: 13px;
  }
}
</style>
