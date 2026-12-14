<script setup>
defineProps({
    label: {
        type: String,
        default: '',
    },
    forId: {
        type: String,
        default: '',
    },
    hint: {
        type: String,
        default: '',
    },
    error: {
        type: String,
        default: '',
    },
    required: {
        type: Boolean,
        default: false,
    },
});
</script>

<template>
    <div class="space-y-1.5">
        <label
            v-if="label"
            :for="forId || undefined"
            class="block text-sm font-medium text-ink"
        >
            {{ label }}
            <span v-if="required" class="ml-0.5 text-danger" aria-hidden="true">*</span>
        </label>

        <slot />

        <p v-if="hint && !error" class="text-xs leading-relaxed text-muted">
            {{ hint }}
        </p>

        <p v-if="error" class="jt-field-error" role="alert">
            {{ error }}
        </p>
    </div>
</template>
