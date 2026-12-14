<script setup>
import { computed } from 'vue';
import { Loader2 } from 'lucide-vue-next';

const props = defineProps({
    variant: {
        type: String,
        default: 'primary',
        validator: (value) => ['primary', 'secondary', 'ghost', 'danger'].includes(value),
    },
    size: {
        type: String,
        default: 'md',
        validator: (value) => ['sm', 'md', 'lg'].includes(value),
    },
    loading: {
        type: Boolean,
        default: false,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    type: {
        type: String,
        default: 'button',
    },
    block: {
        type: Boolean,
        default: false,
    },
});

const variantClasses = computed(() => {
    switch (props.variant) {
        case 'secondary':
            return 'border-[#789e8c] bg-[#f9fef9] text-moss hover:bg-[#edf7f1] hover:border-moss';
        case 'ghost':
            return 'border-transparent bg-transparent text-ink hover:bg-moss/10';
        case 'danger':
            return 'border-transparent bg-danger text-white hover:bg-[#a62b29] shadow-sm';
        case 'primary':
        default:
            return 'border-transparent bg-gradient-to-br from-[#24755a] to-[#1b5e47] text-white hover:from-[#1f6a52] hover:to-[#164f3c] shadow-sm';
    }
});

const sizeClasses = computed(() => {
    switch (props.size) {
        case 'sm':
            return 'min-h-9 px-3 py-1.5 text-sm rounded-lg';
        case 'lg':
            return 'min-h-12 px-5 py-3 text-base rounded-xl';
        case 'md':
        default:
            return 'min-h-11 px-4 py-2.5 text-sm rounded-xl';
    }
});
</script>

<template>
    <button
        :type="type"
        :disabled="disabled || loading"
        :aria-busy="loading || undefined"
        class="inline-flex cursor-pointer items-center justify-center gap-2 border font-semibold leading-snug transition duration-150 focus-visible:outline-2 focus-visible:outline-moss focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        :class="[variantClasses, sizeClasses, block ? 'w-full' : '']"
    >
        <Loader2 v-if="loading" class="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        <slot />
    </button>
</template>
