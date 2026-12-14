<script setup>
import { computed, ref } from 'vue';
import ApexChart from 'vue3-apexcharts';
import { PieChart } from 'lucide-vue-next';
import { useCurrency } from '../../composables/useCurrency';
import EmptyState from '../ui/EmptyState.vue';

const PALETTE = [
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
];

const props = defineProps({
    chartData: {
        type: Object,
        required: true,
    },
});

const { formatCurrency } = useCurrency();
const activeType = ref('expense');

const rawItems = computed(() => {
    const list =
        activeType.value === 'expense'
            ? props.chartData?.expenseByCategory
            : props.chartData?.incomeByCategory;
    return Array.isArray(list) ? list : [];
});

const sortedItems = computed(() =>
    [...rawItems.value]
        .map((item) => ({
            ...item,
            amount: Number(item.amount) || 0,
        }))
        .filter((item) => item.amount > 0)
        .sort((a, b) => b.amount - a.amount),
);

const totalAmount = computed(() =>
    sortedItems.value.reduce((sum, item) => sum + item.amount, 0),
);

const rankedItems = computed(() =>
    sortedItems.value.map((item, index) => {
        const rawPercent = totalAmount.value > 0 ? (item.amount / totalAmount.value) * 100 : 0;
        const displayPercent =
            rawPercent > 0 && rawPercent < 1 ? '<1%' : `${Math.round(rawPercent)}%`;
        return {
            ...item,
            color: PALETTE[index % PALETTE.length],
            percent: rawPercent,
            displayPercent,
        };
    }),
);

const labels = computed(() =>
    rankedItems.value.map((item) => `${item.emoji ?? ''} ${item.name ?? 'ไม่ระบุหมวดหมู่'}`.trim()),
);

const series = computed(() => rankedItems.value.map((item) => item.amount));

const options = computed(() => ({
    chart: {
        type: 'donut',
        fontFamily: 'inherit',
        toolbar: { show: false },
    },
    labels: labels.value,
    colors: rankedItems.value.map((item) => item.color),
    stroke: {
        width: 2,
        colors: ['#fcfff8'],
    },
    legend: {
        show: false,
    },
    dataLabels: {
        enabled: true,
        formatter: (value) => (value < 6 ? '' : `${value.toFixed(0)}%`),
        style: {
            fontSize: '12px',
            fontWeight: 600,
        },
        dropShadow: {
            enabled: false,
        },
    },
    plotOptions: {
        pie: {
            donut: {
                size: '68%',
                labels: {
                    show: true,
                    name: {
                        show: true,
                        fontSize: '13px',
                        color: '#4b635b',
                        offsetY: -4,
                    },
                    value: {
                        show: true,
                        fontSize: '16px',
                        fontWeight: 700,
                        color: '#182622',
                        offsetY: 4,
                        formatter: (val) => formatCurrency(val),
                    },
                    total: {
                        show: true,
                        showAlways: true,
                        label: activeType.value === 'expense' ? 'รายจ่ายรวม' : 'รายรับรวม',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#4b635b',
                        formatter: (w) => {
                            const sum = w.globals.seriesTotals.reduce((a, b) => a + b, 0);
                            return formatCurrency(sum);
                        },
                    },
                },
            },
        },
    },
    tooltip: {
        y: {
            formatter: (val) => formatCurrency(val),
        },
    },
}));
</script>

<template>
    <section class="jt-card mb-4 p-4 sm:p-5">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-semibold text-ink sm:text-lg">
                {{ activeType === 'expense' ? 'สัดส่วนรายจ่าย' : 'สัดส่วนรายรับ' }}
            </h2>

            <div
                role="tablist"
                aria-label="ประเภทสัดส่วน"
                class="inline-flex rounded-xl border border-emerald-900/10 bg-paper p-0.5"
            >
                <button
                    role="tab"
                    type="button"
                    :aria-selected="activeType === 'expense'"
                    class="min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-all sm:text-sm"
                    :class="
                        activeType === 'expense'
                            ? 'bg-expense text-white shadow-xs'
                            : 'text-muted hover:text-ink'
                    "
                    @click="activeType = 'expense'"
                >
                    รายจ่าย
                </button>
                <button
                    role="tab"
                    type="button"
                    :aria-selected="activeType === 'income'"
                    class="min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-all sm:text-sm"
                    :class="
                        activeType === 'income'
                            ? 'bg-income text-white shadow-xs'
                            : 'text-muted hover:text-ink'
                    "
                    @click="activeType = 'income'"
                >
                    รายรับ
                </button>
            </div>
        </div>

        <div v-if="series.length > 0" class="space-y-4">
            <div class="mx-auto max-w-[320px]">
                <ApexChart type="donut" height="250" :options="options" :series="series" />
            </div>

            <ul class="space-y-2.5 border-t border-emerald-950/10 pt-3.5" aria-label="อันดับหมวดหมู่">
                <li
                    v-for="(item, index) in rankedItems"
                    :key="`${activeType}-${item.name}-${index}`"
                    class="space-y-1.5"
                >
                    <div class="flex items-center justify-between gap-2 text-sm">
                        <div class="flex min-w-0 items-center gap-2">
                            <span
                                class="h-2.5 w-2.5 shrink-0 rounded-full"
                                :style="{ backgroundColor: item.color }"
                                aria-hidden="true"
                            />
                            <span v-if="item.emoji" class="shrink-0 text-base leading-none">
                                {{ item.emoji }}
                            </span>
                            <span class="truncate font-medium text-ink">
                                {{ item.name || 'ไม่ระบุหมวดหมู่' }}
                            </span>
                        </div>

                        <div class="flex shrink-0 items-baseline gap-2">
                            <span class="jt-money text-xs font-medium text-muted">
                                {{ item.displayPercent }}
                            </span>
                            <span class="jt-money font-semibold text-ink">
                                {{ formatCurrency(item.amount) }}
                            </span>
                        </div>
                    </div>

                    <div class="h-1.5 w-full overflow-hidden rounded-full bg-emerald-950/5">
                        <div
                            class="h-full rounded-full transition-all duration-500"
                            :style="{
                                width: `${Math.min(100, Math.max(2, item.percent))}%`,
                                backgroundColor: item.color,
                            }"
                        />
                    </div>
                </li>
            </ul>
        </div>

        <EmptyState
            v-else
            title="ยังไม่มีข้อมูลในช่วงเวลานี้"
            :description="
                activeType === 'expense'
                    ? 'ยังไม่มีรายการรายจ่ายในช่วงเวลาที่เลือก'
                    : 'ยังไม่มีรายการรายรับในช่วงเวลาที่เลือก'
            "
        >
            <template #icon>
                <PieChart class="h-7 w-7 text-moss/60" aria-hidden="true" />
            </template>
        </EmptyState>
    </section>
</template>
