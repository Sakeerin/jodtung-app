<script setup>
import { useCurrency } from '../../composables/useCurrency';

defineProps({
    shortcuts: {
        type: Array,
        required: true,
    },
    loading: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits(['edit', 'delete']);
const { formatCurrency } = useCurrency();
</script>

<template>
    <section class="jt-card p-4">
        <h2 class="mb-3 text-lg font-semibold">คำสั่งลัดทั้งหมด</h2>

        <div v-if="loading && !shortcuts.length" role="status" class="space-y-2">
            <div
                v-for="n in 3"
                :key="n"
                class="animate-pulse rounded-xl border border-emerald-100 p-3"
            >
                <div class="h-4 w-32 rounded bg-emerald-100" />
                <div class="mt-2 h-3 w-44 rounded bg-emerald-50" />
            </div>
            <p class="sr-only">กำลังโหลดคำสั่งลัด...</p>
        </div>

        <div v-else-if="shortcuts.length" class="space-y-2">
            <article
                v-for="shortcut in shortcuts"
                :key="shortcut.id"
                class="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 p-3"
            >
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="truncate font-medium">
                            {{ shortcut.emoji || '🔹' }} {{ shortcut.keyword }}
                        </p>
                        <span
                            class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium"
                            :class="
                                shortcut.type === 'income'
                                    ? 'bg-emerald-100 text-income'
                                    : 'bg-red-100 text-expense'
                            "
                        >
                            {{ shortcut.type === 'income' ? 'รายรับ' : 'รายจ่าย' }}
                        </span>
                    </div>

                    <p class="mt-0.5 truncate text-sm text-muted">
                        {{ shortcut.category?.emoji ? `${shortcut.category.emoji} ` : '' }}{{ shortcut.category?.name ?? 'ไม่ระบุหมวดหมู่' }}
                        <span
                            v-if="shortcut.amount != null && shortcut.amount !== ''"
                            class="jt-money ml-1 font-medium"
                        >
                            · {{ formatCurrency(shortcut.amount) }}
                        </span>
                    </p>

                    <p class="mt-0.5 truncate text-xs text-muted">
                        พิมพ์ใน LINE: "{{ shortcut.keyword }} <span class="jt-money">50</span>"
                    </p>
                </div>

                <div class="flex shrink-0 gap-2">
                    <button
                        class="jt-button jt-button-outline text-sm"
                        type="button"
                        @click="emit('edit', shortcut)"
                    >
                        แก้ไข
                    </button>
                    <button
                        class="jt-button border border-red-200 bg-red-50 text-sm text-expense"
                        type="button"
                        @click="emit('delete', shortcut)"
                    >
                        ลบ
                    </button>
                </div>
            </article>
        </div>

        <p v-else class="text-sm text-muted">
            ยังไม่มีคำสั่งลัด — เพิ่มคำสั่งลัดด้านบนเพื่อพิมพ์จดใน LINE ได้รวดเร็วขึ้น
        </p>
    </section>
</template>
