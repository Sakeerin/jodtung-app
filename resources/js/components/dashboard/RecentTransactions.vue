<script setup>
import { useCurrency } from '../../composables/useCurrency';
import { formatThaiDate } from '../../utils/date';

defineProps({
    transactions: {
        type: Array,
        required: true,
    },
});

const { formatSignedCurrency } = useCurrency();
</script>

<template>
    <section class="jt-card p-4">
        <div class="mb-3 flex items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">รายการล่าสุด</h2>
            <router-link
                to="/history"
                class="text-sm font-medium text-emerald-800 underline-offset-2 hover:underline"
            >
                ดูทั้งหมด →
            </router-link>
        </div>

        <div v-if="transactions.length" class="space-y-2">
            <article
                v-for="item in transactions"
                :key="item.id"
                class="rounded-xl border border-emerald-100 p-3"
            >
                <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0 flex-1">
                        <p class="truncate font-medium">
                            {{ item.category?.emoji ? `${item.category.emoji} ` : '' }}{{ item.category?.name ?? 'ไม่ระบุหมวดหมู่' }}
                        </p>
                        <p class="mt-0.5 break-words text-sm text-muted">
                            {{ item.note || 'ไม่มีหมายเหตุ' }}
                        </p>
                        <p class="mt-1 text-xs text-muted">
                            {{ formatThaiDate(item.transaction_date) }}
                        </p>
                    </div>
                    <p
                        class="jt-money shrink-0 font-semibold"
                        :class="item.type === 'income' ? 'text-income' : 'text-expense'"
                    >
                        {{ formatSignedCurrency(item.amount, item.type) }}
                    </p>
                </div>
            </article>
        </div>
        <p v-else class="text-sm text-muted">ยังไม่มีรายการล่าสุด</p>
    </section>
</template>
