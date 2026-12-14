<script setup>
const model = defineModel({ required: true });

const options = [
    { label: 'วันนี้', value: 'summary_today' },
    { label: 'สัปดาห์นี้', value: 'summary_week' },
    { label: 'เดือนนี้', value: 'summary_month' },
    { label: 'ทั้งหมด', value: 'summary_all' },
];
</script>

<template>
    <div
        role="tablist"
        aria-label="ช่วงเวลา"
        class="jt-card mb-4 grid grid-cols-4 gap-1 p-1.5"
    >
        <button
            v-for="option in options"
            :key="option.value"
            role="tab"
            type="button"
            :aria-selected="model === option.value"
            class="min-h-[40px] whitespace-nowrap rounded-xl px-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss sm:px-3 sm:text-sm"
            :class="
                model === option.value
                    ? 'bg-moss text-white shadow-sm'
                    : 'text-muted hover:bg-emerald-50/70 hover:text-ink'
            "
            @click="model = option.value"
        >
            {{ option.label }}
        </button>
    </div>
</template>
