<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Chart,
  CategoryScale,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js'

const props = defineProps<{
  labels: string[]
  amounts: number[]
  chartLabel: string
  formatAmount: (amount: number) => string
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
let chart: Chart<'line', number[], string> | null = null

Chart.register(CategoryScale, Filler, LineController, LineElement, LinearScale, PointElement, Tooltip)

const options: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (context) => context.parsed.y === null ? '' : props.formatAmount(context.parsed.y),
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: '#748198', maxRotation: 0, autoSkip: true },
    },
    y: {
      beginAtZero: true,
      grid: { color: '#e5eaf2' },
      ticks: {
        color: '#748198',
        callback: (value) => props.formatAmount(Number(value)),
      },
    },
  },
  elements: {
    line: { tension: 0.35, borderWidth: 3 },
    point: { radius: 3, hoverRadius: 5 },
  },
}

onMounted(() => {
  if (!canvas.value) throw new Error('Revenue chart canvas is not available')
  chart = new Chart(canvas.value, {
    type: 'line',
    data: {
      labels: props.labels,
      datasets: [{
        data: props.amounts,
        borderColor: '#3867ed',
        backgroundColor: 'rgba(56, 103, 237, 0.12)',
        fill: true,
      }],
    },
    options,
  })
})

watch(
  () => [props.labels, props.amounts],
  () => {
    if (!chart) return
    const dataset = chart.data.datasets[0]
    if (!dataset) return
    chart.data.labels = [...props.labels]
    dataset.data = [...props.amounts]
    chart.update()
  },
  { deep: true },
)

onBeforeUnmount(() => {
  chart?.destroy()
  chart = null
})
</script>

<template>
  <div class="revenue-chart-container">
    <canvas ref="canvas" role="img" :aria-label="chartLabel">{{ chartLabel }}</canvas>
  </div>
</template>

<style scoped>
.revenue-chart-container {
  position: relative;
  width: 100%;
  height: 210px;
}
</style>
