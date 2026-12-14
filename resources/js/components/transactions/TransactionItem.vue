<script setup>
import { useCurrency } from '../../composables/useCurrency';
import { formatThaiDate } from '../../utils/date';

defineProps({
    transaction: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['edit', 'delete']);
const { formatSignedCurrency } = useCurrency();
</script>

<template>
    <article class="jt-card p-4">
        <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
                <p class="truncate font-medium">
                    {{ transaction.category?.emoji ? `${transaction.category.emoji} ` : '' }}{{ transaction.category?.name ?? 'ไม่ระบุหมวดหมู่' }}
                </p>
                <p class="mt-0.5 break-words text-sm text-muted">
                    {{ transaction.note || 'ไม่มีหมายเหตุ' }}
                </p>
                <p class="mt-1 text-xs text-muted">
                    {{ formatThaiDate(transaction.transaction_date) }}
                </p>
            </div>

            <div class="shrink-0 text-right">
                <p
                    class="jt-money text-lg font-semibold"
                    :class="transaction.type === 'income' ? 'text-income' : 'text-expense'"
                >
                    {{ formatSignedCurrency(transaction.amount, transaction.type) }}
                </p>
                <div class="mt-2 flex justify-end gap-2">
                    <button
                        class="jt-button jt-button-outline text-sm"
                        type="button"
                        @click="emit('edit', transaction)"
                    >
                        แก้ไข
                    </button>
                    <button
                        class="jt-button border border-red-200 bg-red-50 text-sm text-expense"
                        type="button"
                        @click="emit('delete', transaction)"
                    >
                        ลบ
                    </button>
                </div>
            </div>
        </div>
    </article>
</template>
