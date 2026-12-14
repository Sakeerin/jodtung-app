<script setup>
import { computed } from 'vue';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-vue-next';
import { useCurrency } from '../../composables/useCurrency';

const props = defineProps({
    summary: {
        type: Object,
        required: true,
    },
});

const { formatCurrency } = useCurrency();

const totalIncome = computed(() => Math.max(0, Number(props.summary?.totalIncome) || 0));
const totalExpense = computed(() => Math.max(0, Number(props.summary?.totalExpense) || 0));

const usagePercent = computed(() => {
    if (totalIncome.value <= 0) {
        return null;
    }
    return Math.round((totalExpense.value / totalIncome.value) * 100);
});

const usageBarWidth = computed(() => {
    if (usagePercent.value === null) {
        return '0%';
    }
    return `${Math.min(100, Math.max(0, usagePercent.value))}%`;
});

const usageBarColor = computed(() => {
    if (usagePercent.value === null) {
        return 'bg-white/80';
    }
    if (usagePercent.value >= 100) {
        return 'bg-rose-300';
    }
    if (usagePercent.value >= 80) {
        return 'bg-amber-300';
    }
    return 'bg-emerald-200';
});
</script>

<template>
    <section class="mb-4 space-y-3">
        <article class="jt-card-hero p-5 text-white">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                        <Wallet class="h-4 w-4 text-white" aria-hidden="true" />
                    </span>
                    <p class="text-sm font-medium text-white/90">ยอดคงเหลือสุทธิ</p>
                </div>

                <span
                    v-if="summary.periodDetail || summary.periodLabel"
                    class="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white/95 backdrop-blur-xs"
                >
                    {{ summary.periodDetail || summary.periodLabel }}
                </span>
            </div>

            <p
                class="jt-money mt-3 truncate text-3xl font-bold tracking-tight text-white sm:text-4xl"
                :title="formatCurrency(summary.balance)"
            >
                {{ formatCurrency(summary.balance) }}
            </p>

            <div v-if="usagePercent !== null" class="mt-4">
                <div class="mb-1.5 flex items-center justify-between text-xs text-white/85">
                    <span>ใช้จ่ายแล้ว {{ usagePercent }}% ของรายรับ</span>
                    <span v-if="usagePercent > 100" class="font-semibold text-rose-200">
                        เกินรายรับ
                    </span>
                </div>
                <div
                    class="h-2 w-full overflow-hidden rounded-full bg-white/20"
                    role="progressbar"
                    :aria-valuenow="Math.min(100, usagePercent)"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    :aria-label="`ใช้จ่ายแล้ว ${usagePercent}% ของรายรับ`"
                >
                    <div
                        class="h-full rounded-full transition-all duration-500"
                        :class="usageBarColor"
                        :style="{ width: usageBarWidth }"
                    />
                </div>
            </div>
        </article>

        <div class="grid grid-cols-2 gap-3">
            <article class="jt-card min-w-0 p-3.5 sm:p-4">
                <div class="flex items-center gap-2">
                    <span
                        class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100/80 text-income"
                    >
                        <ArrowDownLeft class="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p class="truncate text-xs font-medium text-muted sm:text-sm">รายรับ</p>
                </div>
                <p
                    class="jt-money mt-2 truncate text-lg font-bold text-income sm:text-2xl"
                    :title="formatCurrency(summary.totalIncome)"
                >
                    {{ formatCurrency(summary.totalIncome) }}
                </p>
            </article>

            <article class="jt-card min-w-0 p-3.5 sm:p-4">
                <div class="flex items-center gap-2">
                    <span
                        class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-100/80 text-expense"
                    >
                        <ArrowUpRight class="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p class="truncate text-xs font-medium text-muted sm:text-sm">รายจ่าย</p>
                </div>
                <p
                    class="jt-money mt-2 truncate text-lg font-bold text-expense sm:text-2xl"
                    :title="formatCurrency(summary.totalExpense)"
                >
                    {{ formatCurrency(summary.totalExpense) }}
                </p>
            </article>
        </div>
    </section>
</template>
