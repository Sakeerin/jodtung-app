<script setup>
import { useCurrency } from '../../composables/useCurrency';

defineProps({
    summary: {
        type: Object,
        required: true,
    },
});

const { formatCurrency } = useCurrency();
</script>

<template>
    <section class="mb-4">
        <div
            v-if="summary.periodDetail || summary.periodLabel"
            class="mb-2 flex flex-wrap items-center justify-between gap-1 px-1 text-xs text-muted"
        >
            <span v-if="summary.periodLabel" class="font-medium">{{ summary.periodLabel }}</span>
            <span v-if="summary.periodDetail">{{ summary.periodDetail }}</span>
        </div>

        <div class="jt-grid md:grid-cols-3">
            <article class="jt-card min-w-0 p-4">
                <p class="text-sm text-muted">รายรับ</p>
                <p
                    class="jt-money mt-2 truncate text-2xl font-semibold text-income"
                    :title="formatCurrency(summary.totalIncome)"
                >
                    {{ formatCurrency(summary.totalIncome) }}
                </p>
            </article>

            <article class="jt-card min-w-0 p-4">
                <p class="text-sm text-muted">รายจ่าย</p>
                <p
                    class="jt-money mt-2 truncate text-2xl font-semibold text-expense"
                    :title="formatCurrency(summary.totalExpense)"
                >
                    {{ formatCurrency(summary.totalExpense) }}
                </p>
            </article>

            <article class="jt-card min-w-0 p-4">
                <p class="text-sm text-muted">คงเหลือ</p>
                <p
                    class="jt-money mt-2 truncate text-2xl font-semibold"
                    :class="Number(summary.balance) >= 0 ? 'text-income' : 'text-expense'"
                    :title="formatCurrency(summary.balance)"
                >
                    {{ formatCurrency(summary.balance) }}
                </p>
            </article>
        </div>
    </section>
</template>
