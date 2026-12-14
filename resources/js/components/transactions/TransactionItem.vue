<script setup>
import { ChevronRight } from 'lucide-vue-next';
import { useCurrency } from '../../composables/useCurrency';

defineProps({
    transaction: {
        type: Object,
        required: true,
    },
});

const emit = defineEmits(['edit']);
const { formatSignedCurrency } = useCurrency();
</script>

<template>
    <button
        type="button"
        class="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-emerald-50/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-moss"
        @click="emit('edit', transaction)"
    >
        <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-lg"
            aria-hidden="true"
        >
            {{ transaction.category?.emoji || '🧾' }}
        </span>

        <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
                <p class="truncate text-sm font-semibold text-ink sm:text-base">
                    {{ transaction.category?.name ?? 'ไม่ระบุหมวดหมู่' }}
                </p>
                <span
                    v-if="transaction.source === 'line'"
                    class="shrink-0 rounded-full bg-line/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-emerald-800"
                >
                    LINE
                </span>
            </div>

            <p v-if="transaction.note" class="mt-0.5 truncate text-xs text-muted sm:text-sm">
                {{ transaction.note }}
            </p>
        </div>

        <div class="flex shrink-0 items-center gap-1">
            <p
                class="jt-money text-sm font-bold sm:text-base"
                :class="transaction.type === 'income' ? 'text-income' : 'text-expense'"
            >
                {{ formatSignedCurrency(transaction.amount, transaction.type) }}
            </p>
            <ChevronRight class="h-4 w-4 text-muted/60" aria-hidden="true" />
        </div>
    </button>
</template>
