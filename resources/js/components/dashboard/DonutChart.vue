<script setup>
import { computed } from 'vue';
import ApexChart from 'vue3-apexcharts';
import { useCurrency } from '../../composables/useCurrency';

const props = defineProps({
    chartData: {
        type: Object,
        required: true,
    },
});

const { formatCurrency } = useCurrency();

const items = computed(() => props.chartData?.expenseByCategory ?? []);
const labels = computed(() => items.value.map((item) => `${item.emoji ?? ''} ${item.name}`.trim()));
const series = computed(() => items.value.map((item) => Number(item.amount) || 0));

const options = computed(() => ({
    chart: {
        type: 'donut',
        fontFamily: 'inherit',
    },
    labels: labels.value,
    colors: [
        '#1f6a52',
        '#d96c51',
        '#2b6cb0',
        '#d69e2e',
        '#805ad5',
        '#0d9488',
        '#e53e3e',
        '#dd6b20',
        '#4c51bf',
        '#64748b',
    ],
    legend: {
        position: 'bottom',
    },
    dataLabels: {
        formatter: (value) => `${value.toFixed(0)}%`,
    },
    tooltip: {
        y: {
            formatter: (val) => formatCurrency(val),
        },
    },
}));
</script>

<template>
    <section class="jt-card mb-4 p-4">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">สัดส่วนรายจ่าย</h2>
            <p class="jt-money text-sm text-muted">รวม {{ formatCurrency(chartData.totalExpense) }}</p>
        </div>

        <div v-if="series.length > 0">
            <ApexChart type="donut" height="280" :options="options" :series="series" />
        </div>
        <p v-else class="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
            ยังไม่มีข้อมูลรายจ่ายในช่วงเวลานี้
        </p>
    </section>
</template>
