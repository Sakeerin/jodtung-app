<script setup>
import { ChevronRight } from 'lucide-vue-next';
import { useCurrency } from '../../composables/useCurrency';
import { useUiStore } from '../../stores/ui';
import { formatThaiDate } from '../../utils/date';
import EmptyState from '../ui/EmptyState.vue';

defineProps({
    transactions: {
        type: Array,
        required: true,
    },
});

const uiStore = useUiStore();
const { formatSignedCurrency } = useCurrency();
</script>

<template>
    <section class="jt-card p-4 sm:p-5">
        <div class="mb-3 flex items-center justify-between gap-2">
            <h2 class="text-base font-semibold text-ink sm:text-lg">รายการล่าสุด</h2>
            <router-link
                to="/history"
                class="inline-flex min-h-[36px] items-center gap-0.5 rounded-lg px-2 text-sm font-medium text-moss transition-colors hover:bg-emerald-50 hover:text-ink"
            >
                <span>ดูทั้งหมด</span>
                <ChevronRight class="h-4 w-4" aria-hidden="true" />
            </router-link>
        </div>

        <div v-if="transactions.length" class="divide-y divide-emerald-950/10">
            <button
                v-for="item in transactions"
                :key="item.id"
                type="button"
                class="flex w-full items-center gap-3 py-3 text-left transition-colors first:pt-1 last:pb-1 hover:bg-emerald-50/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
                @click="uiStore.openQuickAdd(item)"
            >
                <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-lg"
                    aria-hidden="true"
                >
                    {{ item.category?.emoji || '🧾' }}
                </span>

                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                        <p class="truncate text-sm font-semibold text-ink sm:text-base">
                            {{ item.category?.name ?? 'ไม่ระบุหมวดหมู่' }}
                        </p>
                        <span
                            v-if="item.source === 'line'"
                            class="shrink-0 rounded-full bg-line/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-emerald-800"
                        >
                            LINE
                        </span>
                    </div>

                    <p class="mt-0.5 truncate text-xs text-muted sm:text-sm">
                        <span>{{ formatThaiDate(item.transaction_date) }}</span>
                        <span v-if="item.note"> · {{ item.note }}</span>
                    </p>
                </div>

                <div class="flex shrink-0 items-center gap-1">
                    <p
                        class="jt-money text-sm font-bold sm:text-base"
                        :class="item.type === 'income' ? 'text-income' : 'text-expense'"
                    >
                        {{ formatSignedCurrency(item.amount, item.type) }}
                    </p>
                    <ChevronRight class="h-4 w-4 text-muted/60" aria-hidden="true" />
                </div>
            </button>
        </div>

        <EmptyState
            v-else
            title="ยังไม่มีรายการในช่วงเวลานี้"
            description="เริ่มจดรายรับ-รายจ่ายได้เลย ทั้งบนเว็บและผ่านแชท LINE"
            action-label="+ จดรายการแรกเลย"
            tip="เคล็ดลับ: พิมพ์ 'กาแฟ 65' ในแชท LINE จดตังค์ เพื่อบันทึกทันที"
            @action="uiStore.openQuickAdd()"
        />
    </section>
</template>
