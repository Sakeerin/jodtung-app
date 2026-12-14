<script setup>
defineProps({
    height: {
        type: String,
        default: '1rem',
    },
    width: {
        type: String,
        default: '100%',
    },
    rounded: {
        type: String,
        default: '0.75rem',
    },
});
</script>

<template>
    <div
        aria-hidden="true"
        class="jt-skeleton animate-pulse"
        :style="{
            height,
            width,
            borderRadius: rounded,
        }"
    />
</template>
